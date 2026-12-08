import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "@/services/http";
import * as api from "@/services/activityService";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";

// Socket.IO connection + notifications + activity feed. The socket logs in with the same HttpOnly cookie.
const RealtimeContext = createContext(null);
export const useRealtime = () => useContext(RealtimeContext);

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const { reloadQuiet, notify } = useData();
  const [notifications, setNotifications] = useState([]);
  const [activities, setActivities] = useState([]);
  const [unread, setUnread] = useState(0);
  const [connected, setConnected] = useState(false);
  const seen = useRef(new Set());           // notification ids already shown: never duplicated
  const seenActivity = useRef(new Set());   // activity ids already shown in feed
  const timer = useRef();
  const reloadRef = useRef(reloadQuiet);
  reloadRef.current = reloadQuiet;

  const refresh = useCallback(async () => {
    try {
      const [n, a] = await Promise.all([api.fetchNotifications(), api.fetchActivities(20)]);
      seen.current = new Set(n.items.map((x) => x.id));
      seenActivity.current = new Set(a.map((x) => x.id));
      setNotifications(n.items); setUnread(n.unread); setActivities(a);
    } catch { /* the bell just stays empty */ }
  }, []);

  useEffect(() => {
    if (!user) { setNotifications([]); setActivities([]); setUnread(0); setConnected(false); seen.current = new Set(); seenActivity.current = new Set(); return undefined; }
    refresh();
    const socket = io(SOCKET_URL, { withCredentials: true, transports: ["websocket", "polling"] });
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    const pushActivity = (a) => {
      if (seenActivity.current.has(a.id)) return;
      seenActivity.current.add(a.id);
      setActivities((l) => [a, ...l].slice(0, 30));
    };
    socket.on("activity", (a) => {
      pushActivity(a);
    });
    socket.on("notification", (n) => {
      if (seen.current.has(n.id)) return; // duplicate protection
      seen.current.add(n.id);
      setNotifications((l) => [n, ...l].slice(0, 50));
      pushActivity(n);
      setUnread((c) => c + 1);
      notify(n.message);
      // the data changed: reload lists quietly so the page updates without a refresh
      clearTimeout(timer.current);
      timer.current = setTimeout(() => { reloadRef.current(); window.dispatchEvent(new CustomEvent("pulseworks:live", { detail: n })); }, 400);
    });
    // Logging out (or being deactivated) removes the user, which closes this socket: make sure it is really closed
    return () => { clearTimeout(timer.current); socket.removeAllListeners(); socket.disconnect(); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const markRead = async (id) => {
    const n = notifications.find((x) => x.id === id);
    if (!n || n.read) return;
    setNotifications((l) => l.map((x) => (x.id === id ? { ...x, read: true } : x)));
    setUnread((c) => Math.max(0, c - 1));
    try { await api.markRead(id); } catch { /* ignore */ }
  };
  const markAll = async () => { setNotifications((l) => l.map((n) => ({ ...n, read: true }))); setUnread(0); try { await api.markAllRead(); } catch { /* ignore */ } };

  return <RealtimeContext.Provider value={{ notifications, activities, unread, connected, markRead, markAll, refresh }}>{children}</RealtimeContext.Provider>;
}
