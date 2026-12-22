import { useEffect, useRef, useState } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { AlertCircle, ArrowUpRight, BrainCircuit, Check, CheckCircle2, CircleHelp, FileImage, LoaderCircle, Plus, Save, Sparkles, UploadCloud } from "lucide-react";
import { generateBusinessBrain } from "../lib/api";
import { db, storage } from "../lib/firebase";
import { useWorkspace } from "../context/WorkspaceContext";

const emptyProfile = { name: "", industry: "", location: "", description: "", website: "", phone: "", serviceArea: "", targetAudience: "", brandVoice: "", brandColors: "", goals: "", marketingBudget: "", logoUrl: "" };

export default function BusinessBrain() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;
  const [profile, setProfile] = useState(emptyProfile);
  const [savedProfile, setSavedProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState({ name: "", description: "", price: "", benefits: "", availability: "Available" });
  const [productImage, setProductImage] = useState(null);
  const [addingProduct, setAddingProduct] = useState(false);
  const [brain, setBrain] = useState(null);
  const [brainDraft, setBrainDraft] = useState({ positioning: "", messagingPillars: "", missingInformation: "" });
  const [editingBrain, setEditingBrain] = useState(false);
  const [savingBrain, setSavingBrain] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [brainError, setBrainError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!workspaceId) return undefined;
    const stopProfile = onSnapshot(doc(db, "workspaces", workspaceId, "businessProfiles", "main"), (snapshot) => {
      if (snapshot.exists()) setProfile({ ...emptyProfile, ...snapshot.data() });
    });
    const stopProducts = onSnapshot(collection(db, "workspaces", workspaceId, "products"), (snapshot) => setProducts(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))));
    const stopBrain = onSnapshot(doc(db, "workspaces", workspaceId, "businessBrains", "current"), (snapshot) => {
      const next = snapshot.exists() ? snapshot.data() : null;
      setBrain(next);
      if (next) setBrainDraft({
        positioning: next.positioning || "",
        messagingPillars: (next.messagingPillars || []).join("\n"),
        missingInformation: (next.missingInformation || []).join("\n"),
      });
    });
    return () => { stopProfile(); stopProducts(); stopBrain(); };
  }, [workspaceId]);

  function change(field, value) {
    setProfile((current) => ({ ...current, [field]: value }));
    setSavedProfile(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setProfileError("");
    try {
      await setDoc(doc(db, "workspaces", workspaceId, "businessProfiles", "main"), {
        ...profile,
        name: profile.name.trim(),
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setSavedProfile(true);
    } catch (error) {
      setProfileError(error.message || "Could not save business profile.");
    } finally { setSaving(false); }
  }

  async function addProduct(event) {
    event.preventDefault();
    setAddingProduct(true);
    setProfileError("");
    try {
      let imageUrl = "";
      let imagePath = "";
      if (productImage) {
        if (productImage.size > 10 * 1024 * 1024 || !productImage.type.startsWith("image/")) {
          throw new Error("Choose a product image under 10 MB.");
        }
        imagePath = `workspaces/${workspaceId}/products/product-${Date.now()}-${productImage.name}`;
        const objectRef = ref(storage, imagePath);
        await uploadBytes(objectRef, productImage, { contentType: productImage.type });
        imageUrl = await getDownloadURL(objectRef);
      }
      await addDoc(collection(db, "workspaces", workspaceId, "products"), {
        ...product,
        name: product.name.trim(),
        price: product.price.trim(),
        benefits: product.benefits.split("\n").map((item) => item.trim()).filter(Boolean),
        imageUrl,
        imagePath,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setProduct({ name: "", description: "", price: "", benefits: "", availability: "Available" });
      setProductImage(null);
    } catch (error) { setProfileError(error.message || "Could not add product."); }
    finally { setAddingProduct(false); }
  }

  async function uploadLogo(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !file.type.startsWith("image/")) {
      setProfileError("Choose an image under 10 MB.");
      return;
    }
    setUploading(true);
    setProfileError("");
    try {
      const objectRef = ref(storage, `workspaces/${workspaceId}/brand/logo-${Date.now()}-${file.name}`);
      await uploadBytes(objectRef, file, { contentType: file.type });
      const logoUrl = await getDownloadURL(objectRef);
      const nextProfile = { ...profile, logoUrl };
      setProfile(nextProfile);
      await setDoc(doc(db, "workspaces", workspaceId, "businessProfiles", "main"), { ...nextProfile, updatedAt: serverTimestamp() }, { merge: true });
    } catch (error) { setProfileError(error.message || "Logo upload failed."); }
    finally { setUploading(false); }
  }

  async function buildBrain() {
    setGenerating(true);
    setBrainError("");
    try { await generateBusinessBrain({ workspaceId }); }
    catch (error) { setBrainError(error.message || "Business Brain generation failed."); }
    finally { setGenerating(false); }
  }

  async function saveBrainEdits(event) {
    event.preventDefault();
    setSavingBrain(true);
    setBrainError("");
    try {
      await updateDoc(doc(db, "workspaces", workspaceId, "businessBrains", "current"), {
        positioning: brainDraft.positioning.trim(),
        messagingPillars: brainDraft.messagingPillars.split("\n").map((item) => item.trim()).filter(Boolean),
        missingInformation: brainDraft.missingInformation.split("\n").map((item) => item.trim()).filter(Boolean),
        userEditedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setEditingBrain(false);
    } catch (error) { setBrainError(error.message || "Could not save Business Brain edits."); }
    finally { setSavingBrain(false); }
  }

  const input = (label, field, placeholder, type = "text") => (
    <label className="field-label">{label}<input type={type} value={profile[field] || ""} onChange={(event) => change(field, event.target.value)} placeholder={placeholder} /></label>
  );

  return (
    <div className="page-stack">
      <div className="page-intro-row"><div><span className="eyebrow">FOUNDATION / BUSINESS BRAIN</span><h1>Know the business.<br /><em>Then market it.</em></h1><p>This is the context every marketing workflow draws from. Keep it accurate; the AI should never guess your business facts.</p></div><div className="intro-stamp"><BrainCircuit size={22} /><span>THE SOURCE<br />OF TRUTH</span></div></div>

      <div className="business-layout">
        <div className="business-main">
          <section className="panel form-panel">
            <div className="section-heading"><div><span className="eyebrow">01 / IDENTITY</span><h2>Business profile</h2></div><span className="panel-step">CORE CONTEXT</span></div>
            <form onSubmit={saveProfile}>
              <div className="logo-upload-row">
                <div className="logo-preview">{profile.logoUrl ? <img src={profile.logoUrl} alt="Business logo" /> : <FileImage size={21} />}</div>
                <div className="upload-copy"><strong>Brand logo</strong><span>Upload an image to keep your visual identity close to the work.</span><button type="button" className="text-link" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? "Uploading…" : "Choose image"} <UploadCloud size={14} /></button><input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => uploadLogo(event.target.files?.[0])} /></div>
              </div>
              <div className="form-grid">
                {input("Business name *", "name", "e.g. JoyJoyZin")}
                {input("Industry", "industry", "e.g. Beauty & personal care")}
                {input("Primary location", "location", "e.g. Johannesburg, South Africa")}
                {input("Website", "website", "https://")}
                {input("Contact number", "phone", "+27")}
                {input("Service area", "serviceArea", "Where do you serve customers?")}
              </div>
              <label className="field-label">What does the business do?<textarea rows="3" value={profile.description || ""} onChange={(event) => change("description", event.target.value)} placeholder="Describe the products or services, who they are for, and what makes the business useful." /></label>
              <div className="form-grid">
                {input("Target customers", "targetAudience", "Who normally buys from you?")}
                {input("Brand voice", "brandVoice", "e.g. Expert, warm, direct")}
                {input("Brand colours", "brandColors", "e.g. #161616, ivory, amber")}
                {input("Marketing budget", "marketingBudget", "e.g. R2,000 per month")}
              </div>
              <label className="field-label">Business goals<textarea rows="2" value={profile.goals || ""} onChange={(event) => change("goals", event.target.value)} placeholder="What outcomes matter most? More leads, sales, repeat customers…" /></label>
              {profileError && <div className="inline-error"><AlertCircle size={15} />{profileError}</div>}
              <div className="form-actions"><span className="save-feedback">{savedProfile && <><Check size={14} /> Saved</>}</span><button className="button button-primary" disabled={saving || !profile.name.trim()}>{saving ? "Saving…" : "Save business profile"}<Save size={15} /></button></div>
            </form>
          </section>

          <section className="panel form-panel">
            <div className="section-heading"><div><span className="eyebrow">02 / OFFER</span><h2>Products & services</h2></div><span className="item-count">{products.length} ADDED</span></div>
            <form className="product-form" onSubmit={addProduct}>
              <div className="form-grid">
                <label className="field-label">Product or service name<input required value={product.name} onChange={(event) => setProduct({ ...product, name: event.target.value })} placeholder="e.g. Herbal Shampoo" /></label>
                <label className="field-label">Price (optional)<input value={product.price} onChange={(event) => setProduct({ ...product, price: event.target.value })} placeholder="e.g. R180" /></label>
              </div>
              <label className="field-label">Description<textarea rows="2" required value={product.description} onChange={(event) => setProduct({ ...product, description: event.target.value })} placeholder="What is it? Include only confirmed product details." /></label>
              <label className="field-label">Benefits / features (one per line)<textarea rows="2" value={product.benefits} onChange={(event) => setProduct({ ...product, benefits: event.target.value })} placeholder="Add verified product benefits or features." /></label>
              <label className="field-label">Product image (optional)<input type="file" accept="image/*" onChange={(event) => setProductImage(event.target.files?.[0] || null)} /></label>
              <div className="form-actions"><span className="muted-note">Price and benefits are optional. Never add claims you cannot support.</span><button className="button button-secondary" disabled={addingProduct || !product.name.trim() || !product.description.trim()}><Plus size={15} />{addingProduct ? "Adding…" : "Add product"}</button></div>
            </form>
            {products.length > 0 && <div className="product-list">{products.map((item) => <div className="product-row" key={item.id}>{item.imageUrl ? <img className="product-thumb" src={item.imageUrl} alt="" /> : <div className="product-initial">{item.name?.slice(0, 1).toUpperCase()}</div>}<div className="product-row-copy"><strong>{item.name}</strong><span>{item.description}</span></div><span className="product-price">{item.price || "Price not set"}</span></div>)}</div>}
            {!products.length && <div className="subtle-empty">Your products and services will appear here as you add them.</div>}
          </section>
        </div>

        <aside className="business-aside">
          <section className="brain-card">
            <div className="brain-card-top"><div className="brain-symbol"><Sparkles size={18} /></div><span className={brain ? "brain-state ready" : "brain-state"}>{brain ? "CONTEXT READY" : "AWAITING CONTEXT"}</span></div>
            <span className="eyebrow">03 / INTELLIGENCE</span>
            <h2>Build your<br /><em>Business Brain.</em></h2>
            <p>Turn the details you provide into a structured understanding of your positioning, customers, messaging and content opportunities.</p>
            <div className="brain-checks"><span><CheckCircle2 size={14} /> Uses saved business information</span><span><CheckCircle2 size={14} /> Separates facts from hypotheses</span><span><CheckCircle2 size={14} /> Flags missing information</span></div>
            <button onClick={buildBrain} className="button button-light button-full" disabled={generating || !profile.name.trim()}>{generating ? <><LoaderCircle className="spin" size={15} /> Building your context…</> : <><Sparkles size={15} /> {brain ? "Refresh Business Brain" : "Understand my business"}</>}</button>
            {!profile.name.trim() && <small className="button-hint">Add a business name to begin.</small>}
            {brainError && <div className="brain-error">{brainError}</div>}
          </section>

          {brain ? (
            <section className="panel brain-summary">
              <div className="section-heading"><div><span className="eyebrow">CURRENT UNDERSTANDING</span><h3>Business snapshot</h3></div><span className="brain-live-dot" /></div>
              {!editingBrain ? (
                <>
                  <div className="brain-positioning">{brain.positioning}</div>
                  <div className="brain-summary-item"><span>MESSAGING PILLARS</span><strong>{brain.messagingPillars?.length || 0}</strong></div>
                  <div className="brain-summary-item"><span>CUSTOMER PROFILES</span><strong>{brain.idealCustomerProfiles?.length || 0}</strong></div>
                  <div className="brain-summary-item"><span>CONTENT OPPORTUNITIES</span><strong>{brain.contentOpportunities?.length || 0}</strong></div>
                  {brain.missingInformation?.length > 0 && <div className="missing-info"><CircleHelp size={14} /><span>{brain.missingInformation.length} information gaps to confirm</span></div>}
                  <button className="text-link brain-edit-link" onClick={() => setEditingBrain(true)}>Review and edit understanding <ArrowUpRight size={14} /></button>
                </>
              ) : (
                <form className="brain-edit-form" onSubmit={saveBrainEdits}>
                  <label className="field-label">Business positioning<textarea rows="4" value={brainDraft.positioning} onChange={(event) => setBrainDraft({ ...brainDraft, positioning: event.target.value })} /></label>
                  <label className="field-label">Messaging pillars (one per line)<textarea rows="4" value={brainDraft.messagingPillars} onChange={(event) => setBrainDraft({ ...brainDraft, messagingPillars: event.target.value })} /></label>
                  <label className="field-label">Information to confirm (one per line)<textarea rows="3" value={brainDraft.missingInformation} onChange={(event) => setBrainDraft({ ...brainDraft, missingInformation: event.target.value })} /></label>
                  <div className="brain-edit-actions"><button type="button" className="text-link" onClick={() => setEditingBrain(false)}>Cancel</button><button className="button button-primary button-small" disabled={savingBrain}>{savingBrain ? "Saving…" : "Save edits"}<Save size={13} /></button></div>
                </form>
              )}
            </section>
          ) : <div className="aside-note"><CircleHelp size={16} /><span>The Business Brain is generated from the information you save here. It is not external market research.</span></div>}
        </aside>
      </div>
    </div>
  );
}