import { useEffect, useState } from "react";
import { addDoc, collection, onSnapshot, serverTimestamp } from "firebase/firestore";
import { ArrowRight, ArrowUpRight, BadgeCheck, BriefcaseBusiness, Clapperboard, Clock3, Lightbulb, LoaderCircle, Plus, Sparkles, Target, WandSparkles } from "lucide-react";
import { generateCampaignConcepts, generateCreativeBrief } from "../lib/api";
import { db } from "../lib/firebase";
import { useWorkspace } from "../context/WorkspaceContext";

export default function Campaigns() {
  const { activeWorkspace } = useWorkspace();
  const workspaceId = activeWorkspace?.id;
  const [campaigns, setCampaigns] = useState([]);
  const [products, setProducts] = useState([]);
  const [objective, setObjective] = useState("");
  const [productId, setProductId] = useState("");
  const [offer, setOffer] = useState("");
  const [channels, setChannels] = useState(["Instagram", "TikTok"]);
  const [generating, setGenerating] = useState(false);
  const [busyConcept, setBusyConcept] = useState("");
  const [error, setError] = useState("");
  const [openBrief, setOpenBrief] = useState("");

  useEffect(() => {
    if (!workspaceId) return undefined;
    const stopCampaigns = onSnapshot(collection(db, "workspaces", workspaceId, "campaigns"), (snap) => {
      const rows = snap.docs.map((item) => ({ id: item.id, ...item.data() }));
      rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setCampaigns(rows);
    });
    const stopProducts = onSnapshot(collection(db, "workspaces", workspaceId, "products"), (snap) => setProducts(snap.docs.map((item) => ({ id: item.id, ...item.data() }))));
    return () => { stopCampaigns(); stopProducts(); };
  }, [workspaceId]);

  function toggleChannel(channel) {
    setChannels((current) => current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]);
  }

  async function createCampaign(event) {
    event.preventDefault();
    setGenerating(true);
    setError("");
    try {
      await generateCampaignConcepts({ workspaceId, objective: objective.trim(), productId: productId || null, offer: offer.trim(), channels });
      setObjective("");
      setOffer("");
    } catch (err) { setError(err.message || "Campaign generation failed."); }
    finally { setGenerating(false); }
  }

  async function buildBrief(campaign, concept) {
    setBusyConcept(`${campaign.id}:${concept.id}`);
    setError("");
    try {
      await generateCreativeBrief({ workspaceId, campaignId: campaign.id, conceptId: concept.id });
      setOpenBrief(campaign.id);
    } catch (err) { setError(err.message || "Creative brief generation failed."); }
    finally { setBusyConcept(""); }
  }

  return (
    <div className="page-stack">
      <div className="page-intro-row"><div><span className="eyebrow">STRATEGY / CAMPAIGNS</span><h1>Make a move<br /><em>with a reason.</em></h1><p>Start with a business objective. The AI uses your saved Business Brain to develop five distinct campaign directions.</p></div><div className="intro-stamp campaign-stamp"><Target size={22} /><span>STRATEGY<br />INTO ACTION</span></div></div>

      <div className="campaign-create-layout">
        <section className="panel campaign-create-panel">
          <div className="section-heading"><div><span className="eyebrow">NEW CAMPAIGN / 01</span><h2>What do we need to achieve?</h2></div><span className="new-tag"><Plus size={12} /> NEW BRIEF</span></div>
          <form onSubmit={createCampaign}>
            <label className="field-label">Campaign objective *<textarea required rows="3" value={objective} onChange={(event) => setObjective(event.target.value)} placeholder="e.g. Increase enquiries for our emergency plumbing service among homeowners in Johannesburg." /></label>
            <div className="form-grid">
              <label className="field-label">Promote a product or service<select value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">Choose later / broader campaign</option>{products.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
              <label className="field-label">Offer (optional)<input value={offer} onChange={(event) => setOffer(event.target.value)} placeholder="Only use a confirmed offer" /></label>
            </div>
            <div className="field-label channel-field">Preferred channels <div className="channel-options">{["Instagram", "TikTok", "Facebook", "YouTube", "WhatsApp", "Website"].map((channel) => <button type="button" key={channel} onClick={() => toggleChannel(channel)} className={`channel-pill ${channels.includes(channel) ? "selected" : ""}`}>{channels.includes(channel) && <BadgeCheck size={13} />}{channel}</button>)}</div></div>
            {error && <div className="inline-error">{error}</div>}
            <div className="create-campaign-footer"><span><Sparkles size={14} /> Five strategic concepts. One clear direction.</span><button className="button button-primary" disabled={generating || !objective.trim()}>{generating ? <><LoaderCircle size={15} className="spin" /> Developing ideas…</> : <>Develop campaign ideas <ArrowRight size={15} /></>}</button></div>
          </form>
        </section>
        <aside className="campaign-aside">
          <div className="aside-number">01—05</div>
          <span className="eyebrow">THE PROCESS</span>
          <h3>Strategy before content.</h3>
          <p>Every idea is grounded in your business context. No random captions, no disconnected content prompts.</p>
          <div className="process-step"><span>01</span><div><strong>Business context</strong><small>Your saved profile, products and Business Brain.</small></div></div>
          <div className="process-step"><span>02</span><div><strong>Creative directions</strong><small>Five different strategic angles to consider.</small></div></div>
          <div className="process-step"><span>03</span><div><strong>Production brief</strong><small>One selected concept expanded into a coherent plan.</small></div></div>
          <div className="process-foot"><Lightbulb size={15} /> The AI must not invent prices or product claims.</div>
        </aside>
      </div>

      <section className="section-block campaign-results-section">
        <div className="section-heading"><div><span className="eyebrow">YOUR CAMPAIGN PIPELINE</span><h2>Ideas become work.</h2></div><span className="item-count">{campaigns.length} CAMPAIGNS</span></div>
        {campaigns.length ? (
          <div className="campaign-cards">
            {campaigns.map((campaign) => (
              <article className="panel campaign-card" key={campaign.id}>
                <div className="campaign-card-head"><div><div className="campaign-overline"><BriefcaseBusiness size={13} /> CAMPAIGN</div><h3>{campaign.name}</h3><p>{campaign.objective}</p></div><span className="status-chip">{(campaign.status || "draft").replaceAll("_", " ")}</span></div>
                <div className="concept-grid">
                  {(campaign.concepts || []).map((concept, index) => (
                    <div className={`concept-card ${campaign.selectedConceptId === concept.id ? "concept-selected" : ""}`} key={concept.id}>
                      <div className="concept-index">0{index + 1} <span>{concept.format || "CAMPAIGN IDEA"}</span></div>
                      <h4>{concept.title}</h4>
                      <p className="concept-hook">“{concept.hook}”</p>
                      <p>{concept.coreIdea}</p>
                      <div className="concept-meta"><span><Target size={12} /> {concept.audience}</span></div>
                      <button className="concept-action" disabled={Boolean(busyConcept)} onClick={() => buildBrief(campaign, concept)}>{busyConcept === `${campaign.id}:${concept.id}` ? <><LoaderCircle size={14} className="spin" /> Building brief…</> : campaign.selectedConceptId === concept.id && campaign.creativeBrief ? <>View creative brief <ArrowUpRight size={14} /></> : <>Develop this concept <ArrowRight size={14} /></>}</button>
                    </div>
                  ))}
                </div>
                {campaign.creativeBrief && (
                  <div className="creative-brief-panel">
                    <div className="brief-heading"><div className="brief-icon"><Clapperboard size={17} /></div><div><span className="eyebrow">APPROVED DIRECTION / CREATIVE BRIEF</span><h4>{campaign.creativeBrief.title}</h4></div><button className="text-link" onClick={() => setOpenBrief(openBrief === campaign.id ? "" : campaign.id)}>{openBrief === campaign.id ? "Collapse" : "View brief"} <ArrowUpRight size={14} /></button></div>
                    {openBrief === campaign.id && <div className="brief-content">
                      <div className="brief-summary"><span>KEY MESSAGE</span><p>{campaign.creativeBrief.keyMessage}</p></div>
                      <div className="brief-summary"><span>CREATIVE DIRECTION</span><p>{campaign.creativeBrief.creativeDirection}</p></div>
                      <div className="scene-list">{campaign.creativeBrief.scenes.map((scene) => <div className="scene-row" key={scene.sceneNumber}><span className="scene-number">SCENE {scene.sceneNumber}</span><div><strong>{scene.visual}</strong><p>{scene.action}</p>{scene.dialogue && <blockquote>{scene.dialogue}</blockquote>}<small>{scene.camera} · {scene.lighting}</small></div><span className="scene-duration">{scene.durationSeconds}s</span></div>)}</div>
                      <div className="brief-columns"><div><span>SHOT LIST</span>{(campaign.creativeBrief.shotList || []).map((item) => <p key={item}>— {item}</p>)}</div><div><span>REQUIRED ASSETS</span>{(campaign.creativeBrief.requiredAssets || []).map((item) => <p key={item}>— {item}</p>)}</div></div>
                      {campaign.creativeBrief.claimsToConfirm?.length > 0 && <div className="claims-note"><Clock3 size={14} /> Confirm before production: {campaign.creativeBrief.claimsToConfirm.join("; ")}</div>}
                    </div>}
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : <div className="empty-state"><div className="empty-state-icon"><WandSparkles size={20} /></div><strong>No campaigns yet.</strong><span>Describe the outcome you want. The first five concepts will appear here.</span></div>}
      </section>
    </div>
  );
}