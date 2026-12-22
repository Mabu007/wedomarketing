import { NavLink, Outlet } from "react-router-dom";
import {
  Activity, ArrowUpRight, BrainCircuit, BriefcaseBusiness, CalendarDays, ChevronDown,
  CircleHelp, Clapperboard, Command, LayoutDashboard, LogOut, Settings2, Sparkles,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { useWorkspace } from "../context/WorkspaceContext";

const navigation = [
  { label: "Marketing HQ", to: "/", icon: LayoutDashboard, exact: true },
  { label: "Business Brain", to: "/business", icon: BrainCircuit },
  { label: "Campaigns", to: "/campaigns", icon: BriefcaseBusiness },
  { label: "Creative Studio", to: "/creative", icon: Clapperboard, soon: true },
  { label: "Distribution", to: "/distribution", icon: CalendarDays, soon: true },
  { label: "Analytics", to: "/analytics", icon: Activity, soon: true },
];

export default function AppShell() {
  const { user } = useAuth();
  const { workspaces, activeWorkspace, activeWorkspaceId, setActiveWorkspaceId } = useWorkspace();

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark"><Command size={18} strokeWidth={2.3} /></div>
          <div><div className="brand-name">WeDo<span>.</span></div><div className="brand-caption">MARKETING DEPARTMENT</div></div>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-avatar">{(activeWorkspace?.name || "W").slice(0, 1).toUpperCase()}</div>
          <div className="workspace-meta">
            <span className="eyebrow">WORKSPACE</span>
            <select
              value={activeWorkspaceId || ""}
              onChange={(event) => setActiveWorkspaceId(event.target.value)}
              aria-label="Choose workspace"
            >
              {workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
            </select>
          </div>
          <ChevronDown size={15} className="workspace-chevron" />
        </div>

        <div className="nav-section-label">WORKSPACE</div>
        <nav className="side-nav">
          {navigation.map(({ label, to, icon: Icon, soon, exact }) => (
            <NavLink key={label} to={to} end={exact} className={({ isActive }) => `nav-link ${isActive ? "active" : ""} ${soon ? "nav-soon" : ""}`}>
              <Icon size={17} />
              <span>{label}</span>
              {soon && <span className="soon-dot" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-helper">
            <div className="helper-icon"><Sparkles size={16} /></div>
            <div><strong>Your team, on demand.</strong><span>One clear next step at a time.</span></div>
          </div>
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Settings2 size={17} /><span>Settings</span></NavLink>
          <button className="profile-row" onClick={() => signOut(auth)}>
            <div className="profile-avatar">{(user?.email || "U").slice(0, 1).toUpperCase()}</div>
            <div className="profile-meta"><strong>{user?.displayName || user?.email?.split("@")[0] || "Account"}</strong><span>{user?.email}</span></div>
            <LogOut size={15} className="logout-icon" />
          </button>
        </div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <div className="topbar-context"><span className="status-pulse" /> Your marketing department is ready</div>
          <div className="topbar-actions"><button className="icon-button" aria-label="Help"><CircleHelp size={17} /></button><div className="topbar-divider" /><span className="topbar-date">WORKSPACE OVERVIEW</span></div>
        </header>
        <div className="page-content"><Outlet /></div>
        <footer className="app-footer"><span>WEDO MARKETING</span><span>Built for better marketing decisions <ArrowUpRight size={12} /></span></footer>
      </main>
    </div>
  );
}