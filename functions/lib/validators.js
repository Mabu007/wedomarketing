const isText = (value, min = 1) => typeof value === "string" && value.trim().length >= min;
const isArrayOfText = (value, min = 1) => Array.isArray(value) && value.length >= min && value.every((item) => isText(item));

export function validateBusinessBrain(value) {
  const requiredText = ["positioning", "confidenceNote"];
  if (!value || typeof value !== "object" || requiredText.some((key) => !isText(value[key]))) {
    throw new Error("The AI response is missing required Business Brain fields.");
  }
  const listFields = ["idealCustomerProfiles", "painPoints", "differentiators", "messagingPillars", "contentOpportunities", "missingInformation"];
  for (const field of listFields) {
    if (!Array.isArray(value[field])) throw new Error(`The AI response has an invalid ${field} field.`);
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
  return value.concepts.map((concept, index) => ({ ...concept, id: `concept-${index + 1}` }));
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
