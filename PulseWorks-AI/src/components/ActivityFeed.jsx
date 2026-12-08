import { Activity as Pulse } from "lucide-react";
import Avatar from "@/components/Avatar";
import { Card } from "@/components/ui/card";
import { useRealtime } from "@/context/RealtimeContext";
import { timeAgo } from "@/lib/utils";

// Recent activity, updated live over Socket.IO (no refresh needed)
export default function ActivityFeed({ limit = 8 }) {
  const { activities, connected } = useRealtime();
  const rows = activities.slice(0, limit);
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Pulse size={18} className="text-brand" /> Activity feed</h2>
        <span className="flex items-center gap-1.5 text-xs text-ink/55"><span className={connected ? "h-2 w-2 rounded-full bg-green-500" : "h-2 w-2 rounded-full bg-ink/30"} /> {connected ? "Live" : "Connecting…"}</span>
      </div>
      {rows.length === 0 ? <Card className="border-dashed p-6 text-sm text-ink/65">No activity yet. Create a task or change a status and it appears here instantly.</Card> : (
        <Card className="divide-y divide-line">
          {rows.map((a) => (
            <div key={a.id} className="flex items-start gap-3 px-4 py-3">
              <Avatar name={a.performedBy?.fullName} src={a.performedBy?.avatarUrl} size={32} />
              <div className="min-w-0 flex-1"><p className="text-sm">{a.message}</p><p className="text-xs text-ink/50">{timeAgo(a.createdAt)}</p></div>
            </div>
          ))}
        </Card>
      )}
    </section>
  );
}
