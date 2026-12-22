import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Read Vercel production variables and local Vite env files.
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const firebase = {
    apiKey: env.VITE_FIREBASE_API_KEY || env.FIREBASE_API_KEY || "",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || env.FIREBASE_authDomain || "",
    projectId: env.VITE_FIREBASE_PROJECT_ID || env.FIREBASE_projectId || "",
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || env.FIREBASE_storageBucket || "",
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || env.FIREBASE_messagingSenderId || "",
    appId: env.VITE_FIREBASE_APP_ID || env.FIREBASE_appId || "",
  };

  // Fail closed in Vercel production instead of shipping a deployed app
  // that cannot authenticate or persist data.
  if (process.env.VERCEL && mode === "production") {
    const missing = Object.entries(firebase)
      .filter(([, value]) => typeof value !== "string" || value.trim().length === 0)
      .map(([key]) => key);
    if (missing.length) {
      throw new Error(
        `Missing Firebase Web App environment values for production: ${missing.join(", ")}. ` +
        "Set the FIREBASE_* or VITE_FIREBASE_* variables in Vercel Production and redeploy."
      );
    }
  }

  const firebaseBuildConfig = {
    "import.meta.env.FIREBASE_API_KEY": JSON.stringify(firebase.apiKey),
    "import.meta.env.FIREBASE_authDomain": JSON.stringify(firebase.authDomain),
    "import.meta.env.FIREBASE_projectId": JSON.stringify(firebase.projectId),
    "import.meta.env.FIREBASE_storageBucket": JSON.stringify(firebase.storageBucket),
    "import.meta.env.FIREBASE_messagingSenderId": JSON.stringify(firebase.messagingSenderId),
    "import.meta.env.FIREBASE_appId": JSON.stringify(firebase.appId),
  };

  return {
    plugins: [react()],
    define: firebaseBuildConfig,
    server: { host: "0.0.0.0", port: 5173 },
  };
});
