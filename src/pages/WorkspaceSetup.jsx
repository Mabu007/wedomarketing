import { useState } from "react";
import { createWorkspace } from "../lib/api";
import { ArrowRight, Building2, Sparkles } from "lucide-react";

export default function WorkspaceSetup() {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try { await createWorkspace({ name: name.trim() }); }
    catch (err) { setError(err.message || "Workspace could not be created."); }
    finally { setBusy(false); }
  }

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-icon"><Building2 size={24} /></div>
        <span className="eyebrow">FIRST, YOUR WORKSPACE</span>
        <h1>Where should we<br /><em>get to work?</em></h1>
        <p>Your workspace keeps business information, products, campaigns and generated assets organised in one private place.</p>
        <form onSubmit={submit}>
          <label className="field-label">Workspace name<input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Acme Marketing" /></label>
          {error && <div className="inline-error">{error}</div>}
          <button className="button button-primary button-full" disabled={busy}>{busy ? "Creating workspace…" : "Create workspace"}<ArrowRight size={16} /></button>
        </form>
        <div className="setup-note"><Sparkles size={14} /> You can manage multiple businesses as your operation grows.</div>
      </div>
    </div>
  );
}