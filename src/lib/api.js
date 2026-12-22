import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { auth, db } from "./firebase";

async function callAiEndpoint(path, data) {
  const user = auth?.currentUser;
  if (!user) throw new Error("Sign in to continue.");

  const token = await user.getIdToken();
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(data),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || "The AI request could not be completed.");
  }
  return payload;
}

export async function createWorkspace({ name }) {
  const user = auth?.currentUser;
  if (!db || !user) throw new Error("Sign in to create a workspace.");
  const workspaceName = typeof name === "string" ? name.trim() : "";
  if (!workspaceName || workspaceName.length > 80) {
    throw new Error("Enter a workspace name between 1 and 80 characters.");
  }

  const workspaceRef = doc(collection(db, "workspaces"));
  const batch = writeBatch(db);
  batch.set(workspaceRef, {
    name: workspaceName,
    ownerId: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(workspaceRef, "members", user.uid), {
    uid: user.uid,
    role: "owner",
    joinedAt: serverTimestamp(),
  });
  batch.set(doc(db, "users", user.uid, "workspaces", workspaceRef.id), {
    workspaceId: workspaceRef.id,
    name: workspaceName,
    role: "owner",
    createdAt: serverTimestamp(),
  });
  await batch.commit();
  return { workspaceId: workspaceRef.id };
}

export const generateBusinessBrain = (data) =>
  callAiEndpoint("/api/ai/business-brain", data);

export const generateCampaignConcepts = (data) =>
  callAiEndpoint("/api/ai/campaign-concepts", data);

export const generateCreativeBrief = (data) =>
  callAiEndpoint("/api/ai/creative-brief", data);
