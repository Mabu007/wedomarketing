import { createEndpoint, generateCampaignConceptsHandler } from "../../server/ai.js";

export const config = { maxDuration: 60 };
export default createEndpoint(generateCampaignConceptsHandler);
