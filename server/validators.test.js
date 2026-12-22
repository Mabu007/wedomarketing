import test from "node:test";
import assert from "node:assert/strict";
import {
  validateBusinessBrain,
  validateCampaignConcepts,
  validateCreativeBrief,
} from "./ai.js";

test("Business Brain validator accepts complete structured output", () => {
  const brain = {
    positioning: "A reliable local plumbing business.",
    confidenceNote: "Based only on supplied business information.",
    idealCustomerProfiles: [{ name: "Homeowners" }],
    painPoints: [],
    differentiators: [],
    messagingPillars: ["Reliability"],
    contentOpportunities: [],
    missingInformation: [],
  };
  assert.equal(validateBusinessBrain(brain), brain);
});

test("Business Brain validator rejects missing required fields", () => {
  assert.throws(() => validateBusinessBrain({ positioning: "Only positioning" }));
});

test("Campaign validator requires five concepts and assigns stable IDs", () => {
  const concepts = Array.from({ length: 5 }, (_, index) => ({
    title: "Concept " + index,
    hook: "A strong hook",
    coreIdea: "A clear idea",
    audience: "Local customers",
    callToAction: "Contact the business",
  }));
  const output = validateCampaignConcepts({ concepts });
  assert.equal(output.length, 5);
  assert.equal(output[0].id, "concept-1");
  assert.throws(() => validateCampaignConcepts({ concepts: concepts.slice(0, 4) }));
});

test("Creative brief validator requires a scene breakdown", () => {
  const brief = {
    title: "A shoot-ready brief",
    objective: "Generate enquiries",
    audience: "Homeowners",
    keyMessage: "Reliable service",
    creativeDirection: "Direct and practical",
    callToAction: "Contact us",
    scenes: [{ sceneNumber: 1, visual: "Technician at work" }],
  };
  assert.equal(validateCreativeBrief(brief), brief);
  assert.throws(() => validateCreativeBrief({ ...brief, scenes: [] }));
});
