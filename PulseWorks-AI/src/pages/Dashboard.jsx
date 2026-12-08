import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import ActivityFeed from "@/components/ActivityFeed";
import { ProgressBar } from "@/pages/Projects";
import { fetchDashboard } from "@/services/activityService";
import { AlertTriangle, CheckCircle2, CircleDashed, Loader, RefreshCw, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import Photo from "@/components/Photo";
import { photos } from "@/lib/photos";
import { getTodos } from "@/services/mockService";
import { useFetch } from "@/hooks/useFetch";
import AiWorkloadCard from "@/components/AiWorkloadCard";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { cn, todayISO } from "@/lib/utils";

const prioBadge = { High: "bad", Medium: "warn", Low: "neutral" };
const filters = ["All", "Pending", "Completed"];

export default function Dashboard() {
  const { tasks, people, employeeName, resetAll, notify } = useData();
  const { user, isAdmin, canManage } = useAuth();
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const loadStats = () => fetchDashboard().then((s) => { setStats(s); setStatsError(""); }).catch((e) => setStatsError(e.friendlyMessage));
  useEffect(() => { loadStats(); const h = () => loadStats(); window.addEventListener("pulseworks:live", h); return () => window.removeEventListener("pulseworks:live", h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { data: todos, loading, error, reload } = useFetch(getTodos);
  const [filter, setFilter] = useState("All");

  const shown = useMemo(() => (todos ?? []).filter((t) => filter === "All" || (filter === "Completed" ? t.completed : !t.completed)), [todos, filter]);
  const today = todayISO();
  const weekEnd = new Date(Date.now() + 7 * 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const open = tasks.filter((t) => t.status !== "Completed");
  const late = open.filter((t) => t.dueDate < today).length;
  const dueThisWeek = open.filter((t) => t.dueDate >= today && t.dueDate <= weekEnd).length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const cards = [
    { label: "Pending", value: tasks.filter((t) => t.status === "Pending").length, icon: CircleDashed, tone: "bg-sun/40 text-brand-deep" },
    { label: "In progress", value: tasks.filter((t) => t.status === "In Progress").length, icon: Loader, tone: "bg-brand-tint text-brand" },
    { label: "Finished", value: tasks.filter((t) => t.status === "Completed").length, icon: CheckCircle2, tone: "bg-green-100 text-green-700" },
    { label: "Late", value: late, icon: AlertTriangle, tone: "bg-danger/10 text-danger", warn: true },
  ];
  const upcoming = [...tasks].filter((t) => t.status !== "Completed").sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl">
        <Photo src={photos.dashboard} alt="" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-deep/95 via-brand-deep/80 to-brand-deep/30" />
        <div className="relative flex flex-wrap items-end justify-between gap-6 px-6 py-10 sm:px-10 sm:py-12">
          <div className="text-white">
            <h1 className="text-3xl font-extrabold sm:text-4xl">{greeting}, {user?.fullName?.split(" ")[0]}</h1>
            <p className="mt-2 max-w-md text-lg text-white/85">
              {open.length === 0 ? "No open tasks. Enjoy the quiet." : <>You have <strong>{dueThisWeek}</strong> {dueThisWeek === 1 ? "task" : "tasks"} due this week{late > 0 ? <>, and <strong>{late}</strong> {late === 1 ? "is" : "are"} late</> : ""}.</>}
              {" "}{people.length} {people.length === 1 ? "person" : "people"} on the platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {canManage ? <Button asChild variant="accent" size="lg"><Link to="/app/tasks/new">Add task</Link></Button> : <Button asChild variant="accent" size="lg"><Link to="/app/tasks">My tasks</Link></Button>}
            <Button size="lg" className="bg-white text-brand-deep hover:bg-white/90" onClick={() => window.dispatchEvent(new Event("pulseworks:open-ai"))}>
              <Sparkles size={16} /> Ask AI
            </Button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((s) => (
          <Card key={s.label} className="flex items-center gap-4 p-5">
            <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", s.tone)}><s.icon size={22} /></span>
            <div>
              <p className="font-display text-3xl font-extrabold leading-none">{s.value}</p>
              <p className="mt-1 text-sm text-ink/60">{s.label}</p>
            </div>
          </Card>
        ))}
      </section>

      {statsError && <p role="alert" className="text-sm text-danger">{statsError}</p>}
      {stats && (
        <section>
          <h2 className="mb-3 text-xl font-bold">{isAdmin ? "Company overview" : stats.role === "manager" ? "Your projects and teams" : "Your work"}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              ...(stats.users ? [["Total users", stats.users.total], ["Active users", stats.users.active]] : []),
              ["Teams", stats.teams.total], ["Projects", stats.projects.total],
              ["Active projects", stats.projects.active], ["Completed projects", stats.projects.completed],
              ["Assigned to me", stats.tasks.assignedToMe], ["Overdue tasks", stats.tasks.overdue],
              ...(stats.role !== "employee" ? [["In review", stats.tasks.byStatus["In Review"]]] : []),
            ].map(([label, value]) => (
              <Card key={label} className="p-4"><p className="font-display text-2xl font-extrabold leading-none">{value}</p><p className="mt-1 text-sm text-ink/60">{label}</p></Card>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">{Object.entries(stats.tasks.byStatus).map(([s, n]) => <Badge key={s} variant={s === "Completed" ? "good" : "neutral"}>{s}: {n}</Badge>)}</div>
          {stats.projectProgress.length > 0 && (
            <Card className="mt-4 space-y-4 p-5">
              <h3 className="font-bold">Project progress</h3>
              {stats.projectProgress.map((p) => (
                <div key={p.id}><div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{p.name} <span className="font-normal text-ink/55">({p.status})</span></span><span className="text-ink/60">{p.done}/{p.total} tasks · {p.progress}%</span></div><ProgressBar value={p.progress} /></div>
              ))}
            </Card>
          )}
        </section>
      )}

      <ActivityFeed />

      <AiWorkloadCard />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Due soon</h2>
          <Link to="/app/tasks" className="text-sm font-semibold text-brand underline underline-offset-4">See all tasks</Link>
        </div>
        {upcoming.length === 0 ? (
          <Card className="border-dashed p-6 text-sm text-ink/65">No pending tasks. {canManage ? <Link to="/app/tasks/new" className="font-semibold text-brand underline">Add a task</Link> : "Enjoy the quiet."}</Card>
        ) : (
          <Card className="divide-y divide-line">
            {upcoming.map((t) => (
              <Link key={t.id} to={`/app/tasks/${t.id}/edit`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-paper">
                <div><p className="font-semibold">{t.title}</p><p className="text-sm text-ink/60">{employeeName(t.assigneeId)} · due {t.dueDate}</p></div>
                <div className="flex gap-2"><Badge variant={prioBadge[t.priority]}>{t.priority}</Badge><Badge>{t.status}</Badge></div>
              </Link>
            ))}
          </Card>
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Company to-do list <span className="text-sm font-normal text-ink/50">sample list from an online demo server</span></h2>
          <div className="flex gap-1" role="group" aria-label="Filter the to-do list">
            {filters.map((f) => (
              <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
                className={cn("rounded-full px-3 py-1 text-sm font-medium", filter === f ? "bg-brand text-paper" : "bg-white text-ink/70 ring-1 ring-line hover:bg-brand-tint")}>{f}</button>
            ))}
          </div>
        </div>
        {loading && <ul className="space-y-2" aria-busy="true">{Array.from({ length: 5 }).map((_, i) => <li key={i} className="h-12 animate-pulse rounded-lg bg-ink/10" />)}</ul>}
        {error && (
          <Card className="flex flex-wrap items-center justify-between gap-3 border-danger/40 p-5">
            <p className="text-sm text-danger">{error}</p>
            <Button size="sm" variant="outline" onClick={reload}><RefreshCw size={14} /> Try again</Button>
          </Card>
        )}
        {!loading && !error && (shown.length === 0 ? <p className="text-sm text-ink/60">Nothing to show for this filter.</p> : (
          <Card className="divide-y divide-line">
            {shown.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <p className={cn("text-sm", t.completed && "text-ink/50 line-through")}>{t.title}</p>
                <Badge variant={t.completed ? "good" : "warn"}>{t.completed ? "Completed" : "Pending"}</Badge>
              </div>
            ))}
          </Card>
        ))}
      </section>

      {isAdmin && <div className="border-t border-line pt-4 text-sm text-ink/60">
        <button className="flex items-center gap-1 hover:text-brand" onClick={async () => { try { await resetAll(); notify("Sample tasks restored"); } catch (e) { notify(e.friendlyMessage); } }}><RotateCcw size={14} /> Restore the sample tasks</button>
      </div>}
    </div>
  );
}
