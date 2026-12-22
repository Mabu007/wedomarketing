import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Vercel provides these at build time. Only the Firebase Web App fields
  // are explicitly injected; do not expose arbitrary FIREBASE_* or server secrets.
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const firebaseBuildConfig = {
    "import.meta.env.FIREBASE_API_KEY": JSON.stringify(env.FIREBASE_API_KEY || ""),
    "import.meta.env.FIREBASE_authDomain": JSON.stringify(env.FIREBASE_authDomain || ""),
    "import.meta.env.FIREBASE_projectId": JSON.stringify(env.FIREBASE_projectId || ""),
    "import.meta.env.FIREBASE_storageBucket": JSON.stringify(env.FIREBASE_storageBucket || ""),
    "import.meta.env.FIREBASE_messagingSenderId": JSON.stringify(env.FIREBASE_messagingSenderId || ""),
    "import.meta.env.FIREBASE_appId": JSON.stringify(env.FIREBASE_appId || ""),
  };

  return {
    plugins: [react()],
    define: firebaseBuildConfig,
    server: { host: "0.0.0.0", port: 5173 },
  };
});
