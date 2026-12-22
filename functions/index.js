const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const { generateStructured } = require("./ai/openrouter");
const { validateBusinessBrain, validateCampaignConcepts, validateCreativeBrief } = require("./lib/validators");

initializeApp();
const db = getFirestore();
const OPENROUTER_API_KEY = defineSecret("OPENROUTER_API_KEY");
const OPENROUTER_MODEL = defineString("OPENROUTER_MODEL", { default: "openai/gpt-4o-mini" });
const REGION = "us-central1";
const MAX_DAILY_AI_REQUESTS = 80;

function requiredString(value, field, max = 3000) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new HttpsError("invalid-argument", `A valid ${field} is required.`);
  }
  return value.trim();
}

async function assertWorkspaceMember(uid, workspaceId) {
  const id = requiredString(workspaceId, "workspaceId", 120);
  const member = await db.doc(`workspaces/${id}/members/${uid}`).get();
  if (!member.exists) throw new HttpsError("permission-denied", "You do not have access to this workspace.");
  return { workspaceId: id, role: member.data().role };
}

async function reserveAiRequest(workspaceId) {
  const day = new Date().toISOString().slice(0, 10);
  const ref = db.doc(`workspaces/${workspaceId}/dailyUsage/${day}`);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const count = snapshot.exists ? (snapshot.data().requestCount || 0) : 0;
    if (count >= MAX_DAILY_AI_REQUESTS) {
      throw new HttpsError("resource-exhausted", "This workspace has reached its daily AI request limit.");
    }
    transaction.set(ref, { requestCount: count + 1, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  });
}

async function writeUsage(workspaceId, task, result) {
  await db.collection(`workspaces/${workspaceId}/aiUsage`).add({
    task,
    provider: "openrouter",
    model: result.model,
    promptTokens: result.usage.promptTokens,
    completionTokens: result.usage.completionTokens,
    totalTokens: result.usage.totalTokens,
    costUsd: result.usage.costUsd,
    createdAt: FieldValue.serverTimestamp(),
  });
}

async function getBusinessContext(workspaceId) {
  const [profileSnap, productsSnap, brainSnap] = await Promise.all([
    db.doc(`workspaces/${workspaceId}/businessProfiles/main`).get(),
    db.collection(`workspaces/${workspaceId}/products`).limit(40).get(),
    db.doc(`workspaces/${workspaceId}/businessBrains/current`).get(),
  ]);
  if (!profileSnap.exists) throw new HttpsError("failed-precondition", "Complete your business profile before using the AI.");
  return {
    profile: profileSnap.data(),
    products: productsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    brain: brainSnap.exists ? brainSnap.data() : null,
  };
}

async function invokeAI({ workspaceId, task, system, user, maxTokens }) {
  await reserveAiRequest(workspaceId);
  try {
    const result = await generateStructured({
      apiKey: OPENROUTER_API_KEY.value(),
      model: OPENROUTER_MODEL.value(),
      system,
      user,
      maxTokens,
    });
    await writeUsage(workspaceId, task, result);
    return result.data;
  } catch (error) {
    console.error(`AI task failed: ${task}`, error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("internal", "The AI request could not be completed. Check the server configuration and retry.");
  }
}

exports.createWorkspace = onCall({ region: REGION }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to create a workspace.");
  const name = requiredString(request.data?.name, "workspace name", 80);
  const uid = request.auth.uid;
  const workspaceRef = db.collection("workspaces").doc();
  const now = FieldValue.serverTimestamp();
  const batch = db.batch();
  batch.set(workspaceRef, { name, ownerId: uid, createdAt: now, updatedAt: now });
  batch.set(workspaceRef.collection("members").doc(uid), { uid, role: "owner", joinedAt: now });
  batch.set(db.doc(`users/${uid}/workspaces/${workspaceRef.id}`), {
    workspaceId: workspaceRef.id, name, role: "owner", createdAt: now,
  });
  await batch.commit();
  return { workspaceId: workspaceRef.id };
});

exports.generateBusinessBrain = onCall({ region: REGION, secrets: [OPENROUTER_API_KEY], timeoutSeconds: 120 }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const { workspaceId } = await assertWorkspaceMember(request.auth.uid, request.data?.workspaceId);
  const context = await getBusinessContext(workspaceId);
  await reserveAiRequest(workspaceId);
  let result;
  try {
    result = await generateStructured({
      apiKey: OPENROUTER_API_KEY.value(),
      model: OPENROUTER_MODEL.value(),
      maxTokens: 2600,
      system: [
        "You are a rigorous business researcher building a persistent Business Brain for a marketing operating system.",
        "Use only facts supplied in the input. Never invent products, prices, customer research, testimonials, results, or market evidence.",
        "Separate supplied facts from hypotheses. Label hypotheses explicitly. List missing information and facts that require owner confirmation.",
        "Return one valid JSON object with keys: positioning (string), idealCustomerProfiles (array of objects with name, needs, motivations, objections, evidenceType), painPoints (array of objects with statement, evidenceType, evidence), differentiators (array of objects with statement, evidenceType), messagingPillars (array of strings), contentOpportunities (array of objects with idea, rationale, suggestedFormat, evidenceType), missingInformation (array of strings), confidenceNote (string).",
        "Use evidenceType values such as provided or hypothesis. Do not imply external research has been performed.",
      ].join(" "),
      user: JSON.stringify(context),
    });
    const brain = validateBusinessBrain(result.data);
    await writeUsage(workspaceId, "business_brain", { model: result.model, usage: result.usage });
    await db.doc(`workspaces/${workspaceId}/businessBrains/current`).set({
      ...brain,
      model: result.model,
      sourceUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      version: FieldValue.increment(1),
    }, { merge: true });
    await db.collection(`workspaces/${workspaceId}/activityLogs`).add({
      type: "business_brain_generated", actorId: request.auth.uid, createdAt: FieldValue.serverTimestamp(),
    });
    return { brain };
  } catch (error) {
    console.error("Business Brain generation failed", error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("failed-precondition", error.message || "The Business Brain response was not valid. Retry the request.");
  }
});

exports.generateCampaignConcepts = onCall({ region: REGION, secrets: [OPENROUTER_API_KEY], timeoutSeconds: 120 }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const { workspaceId } = await assertWorkspaceMember(request.auth.uid, request.data?.workspaceId);
  const objective = requiredString(request.data?.objective, "campaign objective", 500);
  const context = await getBusinessContext(workspaceId);
  if (!context.brain) throw new HttpsError("failed-precondition", "Generate the Business Brain before creating a campaign.");
  const product = request.data?.productId ? context.products.find((item) => item.id === request.data.productId) : null;
  const campaignRef = db.collection(`workspaces/${workspaceId}/campaigns`).doc();
  await reserveAiRequest(workspaceId);
  try {
    const result = await generateStructured({
      apiKey: OPENROUTER_API_KEY.value(),
      model: OPENROUTER_MODEL.value(),
      maxTokens: 3000,
      system: [
        "You are a senior advertising strategist and creative director.",
        "Develop exactly five meaningfully different campaign concepts grounded in the supplied business context and Business Brain.",
        "Never invent prices, product claims, customer results, testimonials, or proof. When a fact is missing, avoid the claim or flag it as requiring confirmation.",
        "Return JSON with a concepts array containing exactly five objects. Each object must include: title, strategicAngle, audience, customerTension, hook, coreIdea, format, emotionalDirection, keyMessage, callToAction, whyItCouldWork.",
        "Make the concepts distinct in insight and execution, not just different titles. Write practical concepts suitable for a small business.",
      ].join(" "),
      user: JSON.stringify({
        business: context.profile,
        products: context.products,
        businessBrain: context.brain,
        selectedProduct: product,
        objective,
        offer: request.data?.offer || "",
        channels: Array.isArray(request.data?.channels) ? request.data.channels : [],
        budget: request.data?.budget || "Not specified",
      }),
    });
    const concepts = validateCampaignConcepts(result.data);
    await writeUsage(workspaceId, "campaign_concepts", { model: result.model, usage: result.usage });
    await campaignRef.set({
      name: `${objective.slice(0, 55)}`,
      objective,
      productId: product?.id || null,
      productName: product?.name || null,
      offer: request.data?.offer || "",
      channels: Array.isArray(request.data?.channels) ? request.data.channels : [],
      concepts,
      status: "concepts_ready",
      createdBy: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      model: result.model,
    });
    await db.collection(`workspaces/${workspaceId}/activityLogs`).add({
      type: "campaign_concepts_generated", campaignId: campaignRef.id, actorId: request.auth.uid, createdAt: FieldValue.serverTimestamp(),
    });
    return { campaignId: campaignRef.id, concepts };
  } catch (error) {
    console.error("Campaign concept generation failed", error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError("failed-precondition", error.message || "The campaign concepts were not valid. Retry the request.");
  }
});

exports.generateCreativeBrief = onCall({ region: REGION, secrets: [OPENROUTER_API_KEY], timeoutSeconds: 120 }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const { workspaceId } = await assertWorkspaceMember(request.auth.uid, request.data?.workspaceId);
  const campaignId = requiredString(request.data?.campaignId, "campaignId", 120);
  const conceptId = requiredString(request.data?.conceptId, "conceptId", 80);
  const campaignRef = db.doc(`workspaces/${workspaceId}/campaigns/${campaignId}`);
  const campaignSnap = await campaignRef.get();
  if (!campaignSnap.exists) throw new HttpsError("not-found", "Campaign not found.");
  const campaign = campaignSnap.data();
  const concept = (campaign.concepts || []).find((item) => item.id === conceptId);
  if (!concept) throw new HttpsError("not-found", "The selected campaign concept was not found.");
  const context = await getBusinessContext(workspaceId);
  const briefData = await invokeAI({
    workspaceId,
    task: "creative_brief",
    maxTokens: 3600,
    system: [
      "You are an experienced commercial director preparing a shoot-ready advertising brief.",
      "Build a coherent production plan from the selected concept. Do not invent product facts or unsupported claims.",
      "Return JSON with: title, objective, audience, keyMessage, creativeDirection, visualStyle, durationSeconds (number), aspectRatios (array of strings), callToAction, scenes (array of objects with sceneNumber, durationSeconds, visual, action, dialogue, camera, lighting, sound), shotList (array of strings), requiredAssets (array of strings), productionNotes (array of strings), claimsToConfirm (array of strings).",
      "The scenes must form a coherent progression and every scene must advance the same central idea. Keep the direction practical for a small-business production.",
    ].join(" "),
    user: JSON.stringify({ business: context.profile, selectedProduct: context.products.find((item) => item.id === campaign.productId) || null, campaign, selectedConcept: concept }),
  });
  try {
    const brief = validateCreativeBrief(briefData);
    await campaignRef.update({
      selectedConceptId: conceptId,
      selectedConcept: concept,
      creativeBrief: brief,
      status: "brief_ready",
      updatedAt: FieldValue.serverTimestamp(),
    });
    await db.collection(`workspaces/${workspaceId}/activityLogs`).add({
      type: "creative_brief_generated", campaignId, actorId: request.auth.uid, createdAt: FieldValue.serverTimestamp(),
    });
    return { brief };
  } catch (error) {
    console.error("Creative brief validation failed", error);
    throw new HttpsError("failed-precondition", error.message || "The creative brief was not valid. Retry the request.");
  }
});
