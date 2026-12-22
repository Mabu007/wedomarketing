import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || env.FIREBASE_API_KEY || "",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || env.FIREBASE_authDomain || "",
  projectId: env.VITE_FIREBASE_PROJECT_ID || env.FIREBASE_projectId || "",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || env.FIREBASE_storageBucket || "",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || env.FIREBASE_messagingSenderId || "",
  appId: env.VITE_FIREBASE_APP_ID || env.FIREBASE_appId || "",
};

export const firebaseConfigured = Object.values(config).every(
  (value) => typeof value === "string" && value.trim().length > 0
);

const app = firebaseConfigured ? (getApps().length ? getApp() : initializeApp(config)) : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const storage = app ? getStorage(app) : null;
export const functions = app ? getFunctions(app, env.VITE_FUNCTIONS_REGION || "us-central1") : null;
