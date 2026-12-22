import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { ArrowRight, BrainCircuit, CheckCircle2, Eye, EyeOff, Sparkles } from "lucide-react";
import { auth } from "../lib/firebase";

export default function LoginPage() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(err.message?.replace("Firebase:", "").trim() || "Unable to authenticate. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-visual">
        <div className="auth-visual-top"><div className="brand-mark"><BrainCircuit size={18} /></div><span>MARKETINGVIBES</span></div>
        <div className="auth-hero-copy">
          <div className="mini-label"><Sparkles size={13} /> YOUR AI MARKETING DEPARTMENT</div>
          <h1>Better marketing.<br /><em>Built around</em> your business.</h1>
          <p>Strategy, creative direction and execution — connected by one system that understands your business.</p>
        </div>
        <div className="auth-proof">
          <div className="proof-item"><CheckCircle2 size={16} /><span>One persistent business brain</span></div>
          <div className="proof-item"><CheckCircle2 size={16} /><span>Campaigns with a reason behind them</span></div>
          <div className="proof-item"><CheckCircle2 size={16} /><span>Creative briefs ready for production</span></div>
        </div>
        <div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" /><div className="auth-orbit orbit-three" />
      </div>
      <div className="auth-panel">
        <div className="auth-panel-inner">
          <div className="auth-mobile-brand"><div className="brand-mark"><BrainCircuit size={18} /></div><strong>Marketing<span>Vibes</span></strong></div>
          <span className="eyebrow">GET STARTED</span>
          <h2>{mode === "login" ? "Welcome back." : "Build your workspace."}</h2>
          <p className="auth-subtitle">{mode === "login" ? "Sign in to continue building your marketing operation." : "Create your account. Your first workspace is one step away."}</p>

          <form onSubmit={submit} className="auth-form">
            {mode === "register" && <label className="field-label">Your name<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>}
            <label className="field-label">Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" autoComplete="email" /></label>
            <label className="field-label">Password<div className="password-wrap"><input type={showPassword ? "text" : "password"} required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
            {error && <div className="inline-error">{error}</div>}
            <button className="button button-primary button-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}<ArrowRight size={16} /></button>
          </form>
          <div className="auth-switch">{mode === "login" ? "New to MarketingVibes?" : "Already have an account?"}<button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "Create an account" : "Sign in"}</button></div>
          <div className="auth-footnote">Your business data stays inside your workspace.</div>
        </div>
      </div>
    </div>
  );
}