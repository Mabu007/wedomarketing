import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";

function call(name, data) {
  if (!functions) throw new Error("Firebase is not configured. Add the VITE_FIREBASE_* values to your environment.");
  return httpsCallable(functions, name)(data).then((result) => result.data);
}

export const createWorkspace = (data) => call("createWorkspace", data);
export const generateBusinessBrain = (data) => call("generateBusinessBrain", data);
export const generateCampaignConcepts = (data) => call("generateCampaignConcepts", data);
export const generateCreativeBrief = (data) => call("generateCreativeBrief", data);