import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../lib/firebase";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ user, children }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(() => {
    try { return window.localStorage.getItem(`marketingvibes-workspace-${user.uid}`); }
    catch { return null; }
  });

  useEffect(() => {
    if (!db || !user) return undefined;
    setLoading(true);
    return onSnapshot(
      collection(db, "users", user.uid, "workspaces"),
      (snapshot) => {
        const next = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        next.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setWorkspaces(next);
        setLoading(false);
        if (!next.some((item) => item.id === activeWorkspaceId)) {
          setActiveWorkspaceId(next[0]?.id || null);
        }
      },
      () => setLoading(false)
    );
  }, [user, activeWorkspaceId]);

  useEffect(() => {
    if (!user || !activeWorkspaceId) return;
    try { window.localStorage.setItem(`marketingvibes-workspace-${user.uid}`, activeWorkspaceId); } catch {}
  }, [user, activeWorkspaceId]);

  const activeWorkspace = workspaces.find((item) => item.id === activeWorkspaceId) || null;
  const value = useMemo(() => ({
    workspaces, loading, activeWorkspace, activeWorkspaceId,
    setActiveWorkspaceId,
  }), [workspaces, loading, activeWorkspace, activeWorkspaceId]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  return value;
}