import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { useRealtime } from "@/context/RealtimeContext";
import { timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";

// Bell in the header with a live unread counter and a list of notifications
export default function NotificationBell() {
  const { notifications, unread, markRead, markAll, connected } = useRealtime();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen((o) => !o)} aria-label={`Notifications, ${unread} unread`} aria-expanded={open} className="relative rounded-md p-2 text-ink/70 hover:bg-ink/5">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
        <span className={cn("absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full", connected ? "bg-green-500" : "bg-ink/30")} title={connected ? "Live" : "Offline"} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-line bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <p className="text-sm font-bold">Notifications</p>
            {unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-brand hover:underline">Mark all read</button>}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {notifications.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink/55">Nothing yet. Updates appear here live.</li>}
            {notifications.map((n) => (
              <li key={n.id}>
                <button onClick={() => markRead(n.id)} className={cn("block w-full border-b border-line/60 px-4 py-3 text-left text-sm hover:bg-paper", !n.read && "bg-brand-tint/50")}>
                  <span className={cn(!n.read && "font-semibold")}>{n.message}</span>
                  <span className="mt-0.5 block text-xs text-ink/50">{timeAgo(n.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
