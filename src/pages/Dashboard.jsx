import { useEffect, useState } from "react";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BrainCircuit, BriefcaseBusiness, Building2, CheckCircle2, Clapperboard, Compass, Plus, Sparkles, Target } from "lucide-react";
import { db } from "../lib/firebase";
import { useWorkspace } from "../context/WorkspaceContext";

export default function Dashboard() {
  const { activeWorkspace } = useWorkspace();
  const [profile, setProfile] = useState(null);
  const [brain, setBrain] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const workspaceId = activeWorkspace?.id;

  useEffect(() => {
    if (!workspaceId) return undefined;
    const stopProfile = onSnapshot(doc(db, "workspaces", workspaceId, "businessProfiles", "main"), (snap) => setProfile(snap.exists() ? snap.data() : null));
    const stopBrain = onSnapshot(doc(db, "workspaces", workspaceId, "businessBrains", "current"), (snap) => setBrain(snap.exists() ? snap.data() : null));
    const stopCampaigns = onSnapshot(collection(db, "workspaces", workspaceId, "campaigns"), (snap) => setCampaigns(snap.docs.map((item) => ({ id: item.id, ...item.data() }))));
    return () => { stopProfile(); stopBrain(); stopCampaigns(); };
  }, [workspaceId]);

  const tasks = [
    { title: "Introduce your business", detail: "Give your marketing team the context it needs.", done: Boolean(profile?.name), to: "/business", icon: Building2 },
    { title: "Build your Business Brain", detail: "Turn your business details into reusable marketing context.", done: Boolean(brain), to: "/business", icon: BrainCircuit },
    { title: "Develop your first campaign", detail: "Create five strategic concepts, then choose a direction.", done: campaigns.length > 0, to: "/campaigns", icon: Target },
  ];
  const completed = tasks.filter((task) => task.done).length;

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div><span className="eyebrow">MARKETING HQ / OVERVIEW</span><h1>Your next move<br /><em>starts here.</em></h1><p>One connected marketing operation, built around what your business actually needs.</p></div>
        <div className="welcome-orb"><div className="orb-core"><Sparkles size={25} /></div><span className="orb-ring ring-a" /><span className="orb-ring ring-b" /><span className="orb-ring ring-c" /><span className="orb-caption">INTELLIGENCE<br />IN MOTION</span></div>
      </section>

      <section className="hq-grid">
        <div className="panel onboarding-panel">
          <div className="section-heading"><div><span className="eyebrow">YOUR OPERATING SETUP</span><h2>Build the foundation.</h2></div><span className="progress-count">{completed}<span> / 3</span></span></div>
          <div className="progress-track"><span style={{ width: `${(completed / 3) * 100}%` }} /></div>
          <div className="task-list">
            {tasks.map(({ title, detail, done, to, icon: Icon }, index) => (
              <Link className={`task-row ${done ? "task-done" : ""}`} key={title} to={to}>
                <div className="task-icon">{done ? <CheckCircle2 size={18} /> : <Icon size={18} />}</div>
                <div className="task-copy"><strong>{title}</strong><span>{detail}</span></div>
                <div className="task-trailing">{done ? <span className="complete-label">COMPLETE</span> : <span className="step-label">0{index + 1}</span>}<ArrowUpRight size={15} /></div>
              </Link>
            ))}
          </div>
        </div>

        <div className="panel snapshot-panel">
          <div className="section-heading"><div><span className="eyebrow">WORKSPACE SNAPSHOT</span><h2>{profile?.name || activeWorkspace?.name || "Your business"}</h2></div><span className="live-tag"><span /> LIVE</span></div>
          <div className="snapshot-metrics">
            <div><span>CAMPAIGNS</span><strong>{campaigns.length}</strong><small>Created in this workspace</small></div>
            <div><span>BUSINESS BRAIN</span><strong className="metric-word">{brain ? "Ready" : "Pending"}</strong><small>{brain ? "Context available to AI" : "Business context not generated"}</small></div>
          </div>
          <div className="snapshot-footer"><span>{profile?.industry || "Industry not set"}</span><span>{profile?.location || "Location not set"}</span></div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">WORKFLOW</span><h2>What do you want to move forward?</h2></div></div>
        <div className="action-grid">
          <Link to="/business" className="action-card"><div className="action-card-top"><div className="action-symbol purple"><BrainCircuit size={19} /></div><ArrowUpRight size={16} /></div><strong>Understand my business</strong><span>Build a persistent source of truth for better marketing decisions.</span><small>BUSINESS BRAIN</small></Link>
          <Link to="/campaigns" className="action-card"><div className="action-card-top"><div className="action-symbol mint"><Target size={19} /></div><ArrowUpRight size={16} /></div><strong>Develop a campaign</strong><span>Turn a business objective into five distinct creative directions.</span><small>STRATEGY + CREATIVE</small></Link>
          <div className="action-card action-card-muted"><div className="action-card-top"><div className="action-symbol amber"><Clapperboard size={19} /></div><span className="coming-chip">NEXT PHASE</span></div><strong>Produce an advertisement</strong><span>Turn an approved brief into production-ready assets.</span><small>PRODUCTION STUDIO</small></div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><span className="eyebrow">RECENT CAMPAIGNS</span><h2>Work in motion.</h2></div><Link to="/campaigns" className="text-link">View campaigns <ArrowRight size={14} /></Link></div>
        {campaigns.length ? (
          <div className="campaign-list">
            {campaigns.slice(0, 4).map((campaign) => <Link to="/campaigns" className="campaign-list-row" key={campaign.id}><div className="campaign-list-icon"><BriefcaseBusiness size={17} /></div><div className="campaign-list-copy"><strong>{campaign.name}</strong><span>{campaign.objective}</span></div><span className="status-chip">{(campaign.status || "draft").replaceAll("_", " ")}</span><ArrowUpRight size={15} /></Link>)}
          </div>
        ) : <div className="empty-state compact-empty"><div className="empty-state-icon"><Compass size={19} /></div><div><strong>Your first campaign will live here.</strong><span>Start with an objective. The system will build the creative directions.</span></div><Link to="/campaigns" className="button button-secondary button-small">Create campaign <Plus size={14} /></Link></div>}
      </section>
    </div>
  );
}