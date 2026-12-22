import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

let app;

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getAdminApp() {
  if (app) return app;
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!encoded) {
    throw new ApiError(503, "Add FIREBASE_SERVICE_ACCOUNT_BASE64 to Vercel Production before using AI features.");
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
  } catch {
    throw new ApiError(503, "FIREBASE_SERVICE_ACCOUNT_BASE64 must contain base64-encoded service-account JSON.");
  }

  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new ApiError(503, "The Firebase service account is missing project_id, client_email or private_key.");
  }

  const expectedProjectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.FIREBASE_projectId ||
    process.env.FIREBASE_PROJECT_ID;
  if (expectedProjectId && expectedProjectId !== serviceAccount.project_id) {
    throw new ApiError(503, "The Firebase Admin service account and frontend use different Firebase projects.");
  }

  const existing = getApps().find((item) => item.name === "marketingvibes-server");
  app = existing || initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.project_id,
  }, "marketingvibes-server");
  return app;
}

function adminAuth() {
  return getAuth(getAdminApp());
}

function adminDb() {
  return getFirestore(getAdminApp());
}

async function verifyRequestUser(req) {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new ApiError(401, "Sign in to continue.");
  try {
    return await adminAuth().verifyIdToken(match[1], true);
  } catch {
    throw new ApiError(401, "Your session is invalid or expired. Sign in again.");
  }
}

export function createEndpoint(handler) {
  return async function endpoint(req, res) {
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed." });
    }

    try {
      const user = await verifyRequestUser(req);
      if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        throw new ApiError(400, "A valid JSON request body is required.");
      }
      const result = await handler({ uid: user.uid, data: req.body });
      return res.status(200).json(result ?? { ok: true });
    } catch (error) {
      const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
      if (statusCode >= 500 && statusCode !== 503) {
        console.error("MarketingVibes API error:", error);
      }
      const message = statusCode < 500 || statusCode === 503
        ? error.message
        : "The request could not be completed. Check the Vercel function logs.";
      return res.status(statusCode).json({ error: message });
    }
  };
}

const DEFAULT_MODEL = "openai/gpt-4o-mini";
const MAX_DAILY_AI_REQUESTS = 80;
const ALLOWED_ROLES = ["owner", "admin", "editor"];

async function generateStructured({ system, user, maxTokens = 2400 }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new ApiError(503, "OPENROUTER_API_KEY is missing from Vercel.");

  let response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(50000),
      headers: {
        Authorization: "Bearer " + apiKey,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "https://marketingvibes-psi.vercel.app",
        "X-Title": "MarketingVibes",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        temperature: 0.65,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      throw new ApiError(504, "The AI provider took too long to respond. Please retry.");
    }
    throw new ApiError(502, "Could not connect to the OpenRouter API.");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const providerMessage = payload?.error?.message;
    throw new ApiError(502, providerMessage
      ? "OpenRouter request failed: " + String(providerMessage).slice(0, 300)
      : "OpenRouter request failed (HTTP " + response.status + ").");
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new ApiError(502, "The AI provider returned an empty response.");
  }

  let data;
  try {
    data = JSON.parse(content);
  } catch {
    throw new ApiError(502, "The AI provider returned invalid JSON. Please retry the request.");
  }

  return {
    data,
    model: payload?.model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
    usage: {
      promptTokens: payload?.usage?.prompt_tokens ?? null,
      completionTokens: payload?.usage?.completion_tokens ?? null,
      totalTokens: payload?.usage?.total_tokens ?? null,
      costUsd: payload?.usage?.cost ?? null,
    },
  };
}

const isText = (value, min = 1) => typeof value === "string" && value.trim().length >= min;

export function validateBusinessBrain(value) {
  const requiredText = ["positioning", "confidenceNote"];
  if (!value || typeof value !== "object" || requiredText.some((key) => !isText(value[key]))) {
    throw new Error("The AI response is missing required Business Brain fields.");
  }
  const listFields = ["idealCustomerProfiles", "painPoints", "differentiators", "messagingPillars", "contentOpportunities", "missingInformation"];
  for (const field of listFields) {
    if (!Array.isArray(value[field])) throw new Error("The AI response has an invalid " + field + " field.");
  }
  if (value.idealCustomerProfiles.length < 1 || value.messagingPillars.length < 1) {
    throw new Error("The AI response did not provide enough usable Business Brain detail.");
  }
  return value;
}

export function validateCampaignConcepts(value) {
  if (!value || !Array.isArray(value.concepts) || value.concepts.length !== 5) {
    throw new Error("The AI must return exactly five campaign concepts.");
  }
  for (const concept of value.concepts) {
    if (!isText(concept.title) || !isText(concept.hook) || !isText(concept.coreIdea) || !isText(concept.audience) || !isText(concept.callToAction)) {
      throw new Error("One or more campaign concepts are missing required fields.");
    }
  }
  return value.concepts.map((concept, index) => ({ ...concept, id: "concept-" + (index + 1) }));
}

export function validateCreativeBrief(value) {
  const required = ["title", "objective", "audience", "keyMessage", "creativeDirection", "callToAction"];
  if (!value || typeof value !== "object" || required.some((key) => !isText(value[key]))) {
    throw new Error("The AI response is missing required creative brief fields.");
  }
  if (!Array.isArray(value.scenes) || value.scenes.length < 1) {
    throw new Error("The AI response did not provide a valid scene breakdown.");
  }
  return value;
}

function requiredString(value, field, max = 3000) {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new ApiError(400, "A valid " + field + " is required.");
  }
  return value.trim();
}

async function assertWorkspaceMember(uid, workspaceId) {
  const id = requiredString(workspaceId, "workspaceId", 120);
  const member = await adminDb().doc("workspaces/" + id + "/members/" + uid).get();
  if (!member.exists) throw new ApiError(403, "You do not have access to this workspace.");
  if (!ALLOWED_ROLES.includes(member.data().role)) {
    throw new ApiError(403, "Your workspace role cannot generate AI content.");
  }
  return id;
}

async function reserveAiRequest(workspaceId) {
  const day = new Date().toISOString().slice(0, 10);
  const ref = adminDb().doc("workspaces/" + workspaceId + "/dailyUsage/" + day);
  await adminDb().runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const count = snapshot.exists ? Number(snapshot.data().requestCount || 0) : 0;
    if (count >= MAX_DAILY_AI_REQUESTS) {
      throw new ApiError(429, "This workspace has reached its daily AI request limit.");
    }
    transaction.set(ref, {
      requestCount: count + 1,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  });
}

async function writeUsage(workspaceId, task, result) {
  await adminDb().collection("workspaces/" + workspaceId + "/aiUsage").add({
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
    adminDb().doc("workspaces/" + workspaceId + "/businessProfiles/main").get(),
    adminDb().collection("workspaces/" + workspaceId + "/products").limit(40).get(),
    adminDb().doc("workspaces/" + workspaceId + "/businessBrains/current").get(),
  ]);
  if (!profileSnap.exists) throw new ApiError(412, "Complete your business profile before using the AI.");
  return {
    profile: profileSnap.data(),
    products: productsSnap.docs.map((item) => ({ id: item.id, ...item.data() })),
    brain: brainSnap.exists ? brainSnap.data() : null,
  };
}

async function writeActivity(workspaceId, entry) {
  await adminDb().collection("workspaces/" + workspaceId + "/activityLogs").add({
    ...entry,
    createdAt: FieldValue.serverTimestamp(),
  });
}

export async function generateBusinessBrainHandler({ uid, data }) {
  const workspaceId = await assertWorkspaceMember(uid, data.workspaceId);
  const context = await getBusinessContext(workspaceId);
  await reserveAiRequest(workspaceId);
  try {
    const result = await generateStructured({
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
    await writeUsage(workspaceId, "business_brain", result);
    await adminDb().doc("workspaces/" + workspaceId + "/businessBrains/current").set({
      ...brain,
      model: result.model,
      sourceUpdatedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      version: FieldValue.increment(1),
    }, { merge: true });
    await writeActivity(workspaceId, { type: "business_brain_generated", actorId: uid });
    return { brain };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("Business Brain generation failed:", error);
    throw new ApiError(422, error.message || "The Business Brain response was not valid. Retry the request.");
  }
}

export async function generateCampaignConceptsHandler({ uid, data }) {
  const workspaceId = await assertWorkspaceMember(uid, data.workspaceId);
  const objective = requiredString(data.objective, "campaign objective", 500);
  const context = await getBusinessContext(workspaceId);
  if (!context.brain) throw new ApiError(412, "Generate the Business Brain before creating a campaign.");

  const productId = data.productId ? requiredString(data.productId, "productId", 120) : null;
  const product = productId ? context.products.find((item) => item.id === productId) : null;
  if (productId && !product) throw new ApiError(404, "The selected product was not found in this workspace.");
  const channels = Array.isArray(data.channels)
    ? data.channels.filter((item) => typeof item === "string").slice(0, 6)
    : [];

  await reserveAiRequest(workspaceId);
  const campaignRef = adminDb().collection("workspaces/" + workspaceId + "/campaigns").doc();
  try {
    const result = await generateStructured({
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
        offer: typeof data.offer === "string" ? data.offer.slice(0, 500) : "",
        channels,
        budget: typeof data.budget === "string" ? data.budget.slice(0, 120) : "Not specified",
      }),
    });

    const concepts = validateCampaignConcepts(result.data);
    await writeUsage(workspaceId, "campaign_concepts", result);
    await campaignRef.set({
      name: objective.slice(0, 55),
      objective,
      productId: product?.id || null,
      productName: product?.name || null,
      offer: typeof data.offer === "string" ? data.offer.slice(0, 500) : "",
      channels,
      concepts,
      status: "concepts_ready",
      createdBy: uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      model: result.model,
    });
    await writeActivity(workspaceId, {
      type: "campaign_concepts_generated",
      campaignId: campaignRef.id,
      actorId: uid,
    });
    return { campaignId: campaignRef.id, concepts };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("Campaign concept generation failed:", error);
    throw new ApiError(422, error.message || "The campaign concepts were not valid. Retry the request.");
  }
}

export async function generateCreativeBriefHandler({ uid, data }) {
  const workspaceId = await assertWorkspaceMember(uid, data.workspaceId);
  const campaignId = requiredString(data.campaignId, "campaignId", 120);
  const conceptId = requiredString(data.conceptId, "conceptId", 80);
  const campaignRef = adminDb().doc("workspaces/" + workspaceId + "/campaigns/" + campaignId);
  const campaignSnap = await campaignRef.get();
  if (!campaignSnap.exists) throw new ApiError(404, "Campaign not found.");

  const campaign = campaignSnap.data();
  const concept = (campaign.concepts || []).find((item) => item.id === conceptId);
  if (!concept) throw new ApiError(404, "The selected campaign concept was not found.");
  const context = await getBusinessContext(workspaceId);
  await reserveAiRequest(workspaceId);

  try {
    const result = await generateStructured({
      maxTokens: 3600,
      system: [
        "You are an experienced commercial director preparing a shoot-ready advertising brief.",
        "Build a coherent production plan from the selected concept. Do not invent product facts or unsupported claims.",
        "Return JSON with: title, objective, audience, keyMessage, creativeDirection, visualStyle, durationSeconds (number), aspectRatios (array of strings), callToAction, scenes (array of objects with sceneNumber, durationSeconds, visual, action, dialogue, camera, lighting, sound), shotList (array of strings), requiredAssets (array of strings), productionNotes (array of strings), claimsToConfirm (array of strings).",
        "The scenes must form a coherent progression and every scene must advance the same central idea. Keep the direction practical for a small-business production.",
      ].join(" "),
      user: JSON.stringify({
        business: context.profile,
        selectedProduct: context.products.find((item) => item.id === campaign.productId) || null,
        campaign,
        selectedConcept: concept,
      }),
    });

    const brief = validateCreativeBrief(result.data);
    await writeUsage(workspaceId, "creative_brief", result);
    await campaignRef.update({
      selectedConceptId: conceptId,
      selectedConcept: concept,
      creativeBrief: brief,
      status: "brief_ready",
      updatedAt: FieldValue.serverTimestamp(),
    });
    await writeActivity(workspaceId, {
      type: "creative_brief_generated",
      campaignId,
      actorId: uid,
    });
    return { brief };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error("Creative brief generation failed:", error);
    throw new ApiError(422, error.message || "The creative brief was not valid. Retry the request.");
  }
}
