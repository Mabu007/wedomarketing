const test = require("node:test");
const assert = require("node:assert/strict");
const { validateBusinessBrain, validateCampaignConcepts, validateCreativeBrief } = require("../lib/validators");

test("Business Brain accepts required structured sections", () => {
  const brain = {
    positioning: "A service-led business for local homeowners.",
    idealCustomerProfiles: [{ name: "Homeowners", needs: "Reliable service" }],
    painPoints: [],
    differentiators: [],
    messagingPillars: ["Reliability"],
    contentOpportunities: [],
    missingInformation: [],
    confidenceNote: "Based on owner-supplied information.",
  };
  assert.equal(validateBusinessBrain(brain), brain);
});

test("Business Brain rejects missing required fields", () => {
  assert.throws(() => validateBusinessBrain({ positioning: "" }), /missing required/i);
});

test("Campaign concepts accept exactly five usable concepts and assign stable IDs", () => {
  const concepts = Array.from({ length: 5 }, (_, index) => ({
    title: `Concept ${index + 1}`,
    hook: "A clear opening hook.",
    coreIdea: "A distinct campaign idea.",
    audience: "Local customers",
    callToAction: "Contact the business",
  }));
  const validated = validateCampaignConcepts({ concepts });
  assert.equal(validated.length, 5);
  assert.equal(validated[4].id, "concept-5");
});

test("Campaign concept validator rejects any count other than five", () => {
  const concepts = Array.from({ length: 4 }, () => ({ title: "Title", hook: "Hook", coreIdea: "Idea", audience: "Audience", callToAction: "CTA" }));
  assert.throws(() => validateCampaignConcepts({ concepts }), /exactly five/i);
});

test("Campaign concept validator rejects missing required fields", () => {
  const concepts = Array.from({ length: 5 }, () => ({ title: "Title", hook: "Hook", coreIdea: "Idea", audience: "Audience" }));
  assert.throws(() => validateCampaignConcepts({ concepts }), /missing required/i);
});

test("Creative brief requires a scene breakdown", () => {
  const brief = {
    title: "Creative brief",
    objective: "Generate enquiries",
    audience: "Homeowners",
    keyMessage: "A clear message",
    creativeDirection: "Show the problem and the solution",
    callToAction: "Call now",
    scenes: [{ sceneNumber: 1, visual: "A leaking tap" }],
  };
  assert.equal(validateCreativeBrief(brief), brief);
  assert.throws(() => validateCreativeBrief({ ...brief, scenes: [] }), /scene breakdown/i);
});
