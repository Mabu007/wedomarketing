import { createEndpoint, generateBusinessBrainHandler } from "../../server/ai.js";

export const config = { maxDuration: 60 };
export default createEndpoint(generateBusinessBrainHandler);
