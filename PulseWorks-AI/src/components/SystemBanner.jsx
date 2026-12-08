import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Conditional rendering: every status has its own colour and message.
const STATUS = {
  checking:    { label: "Checking",  dot: "bg-ink/30",    bar: "bg-ink/10 text-ink",   msg: "Checking your connection…" },
  operational: { label: "Online",    dot: "bg-green-500", bar: "bg-brand text-white",  msg: "Everything is working fine." },
  degraded:    { label: "Slow",      dot: "bg-sun",       bar: "bg-sun text-ink",      msg: "The app is slower than usual. Please be patient." },
  maintenance: { label: "Updating",  dot: "bg-sun",       bar: "bg-ink text-white",    msg: "We are updating the app. Saving may take a bit longer." },
  outage:      { label: "Offline",   dot: "bg-danger",    bar: "bg-danger text-white", msg: "Can't connect to the server right now. Please try again in a minute." },
};

function useClock(everyMs) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), everyMs); return () => clearInterval(t); }, [everyMs]);
  return now;
}
const stamp = (d) => d.toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// variant "bar":    a coloured strip at the very top. It only appears when something is wrong, like most real apps.
// variant "footer": one quiet line at the bottom of the page that always shows app, environment, status and time.
export default function SystemBanner({ appName = "PulseWorks", environment = "development", status = "operational", variant = "bar", className }) {
  const now = useClock(variant === "bar" ? 1000 : 15000);
  const s = STATUS[status] ?? STATUS.checking;
  const env = environment === "development" ? "Test version" : "Live version";

  if (variant === "footer") {
    return (
      <p role="status" className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/55", className)}>
        <span className="flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", s.dot)} />{appName} is {s.label.toLowerCase()}</span>
        <span>{env}</span>
        <time dateTime={now.toISOString()}>{stamp(now)}</time>
      </p>
    );
  }

  if (status === "operational" || status === "checking") return null;
  return (
    <div role="status" className={cn("px-4 py-2 text-sm", s.bar, className)}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <p><strong className="font-semibold">{appName} · {s.label}.</strong> {s.msg}</p>
        <p className="text-xs opacity-90">{env} · <time dateTime={now.toISOString()} className="tabular-nums">{stamp(now)}</time></p>
      </div>
    </div>
  );
}
