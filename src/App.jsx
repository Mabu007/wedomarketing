import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import { firebaseConfigured } from "./lib/firebase";
import AppShell from "./components/AppShell";
import LoginPage from "./pages/LoginPage";
import WorkspaceSetup from "./pages/WorkspaceSetup";
import Dashboard from "./pages/Dashboard";
import BusinessBrain from "./pages/BusinessBrain";
import Campaigns from "./pages/Campaigns";
import { AlertTriangle, LoaderCircle, Settings2 } from "lucide-react";

function LoadingScreen() {
  return <div className="loading-screen"><div className="loading-mark"><LoaderCircle className="spin" size={22} /></div><span>Preparing your workspace…</span></div>;
}

function ConfigurationScreen() {
  return (
    <div className="config-screen">
      <div className="config-card">
        <div className="config-icon"><Settings2 size={22} /></div>
        <span className="eyebrow">VERCEL CONFIGURATION REQUIRED</span>
        <h1>Connect your<br /><em>Firebase project.</em></h1>
        <p>The frontend is deployed, but its Firebase Web App configuration is incomplete. MarketingVibes needs these values at Vercel build time before it can authenticate users or save workspace data.</p>
        <div className="config-env-list">
          <code>FIREBASE_API_KEY</code>
          <code>FIREBASE_authDomain</code>
          <code>FIREBASE_projectId</code>
          <code>FIREBASE_storageBucket</code>
          <code>FIREBASE_messagingSenderId</code>
          <code>FIREBASE_appId</code>
        </div>
        <p>Open Vercel → MarketingVibes → Settings → Environment Variables. Make sure all six are set for <strong>Production</strong>, then redeploy the latest commit.</p>
        <div className="config-note"><AlertTriangle size={15} /> Never add the OpenRouter key to a VITE_ variable. It belongs in the Firebase Functions secret store for the current backend.</div>
      </div>
    </div>
  );
}

function WorkspaceGate() {
  const { workspaces, loading, activeWorkspace } = useWorkspace();
  if (loading) return <LoadingScreen />;
  if (!workspaces.length) return <WorkspaceSetup />;
  if (!activeWorkspace) return <LoadingScreen />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/business" element={<BusinessBrain />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/creative" element={<Navigate to="/campaigns" replace />} />
          <Route path="/distribution" element={<Navigate to="/" replace />} />
          <Route path="/analytics" element={<Navigate to="/" replace />} />
          <Route path="/settings" element={<Navigate to="/business" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function AuthenticatedApp() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!firebaseConfigured) return <ConfigurationScreen />;
  if (!user) return <LoginPage />;
  return <WorkspaceProvider user={user}><WorkspaceGate /></WorkspaceProvider>;
}

export default function App() {
  return <AuthProvider><AuthenticatedApp /></AuthProvider>;
}
