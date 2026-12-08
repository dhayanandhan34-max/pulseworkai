import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import AiAutoSummarizer from "@/components/AiAutoSummarizer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { PRIORITIES, STATUSES } from "@/lib/schemas";
import { thumb, todayISO } from "@/lib/utils";

const prioBadge = { High: "bad", Medium: "warn", Low: "neutral" };
const rank = { High: 3, Medium: 2, Low: 1 };

// READ (list, search, filter, sort) + quick status UPDATE + DELETE
export default function Tasks() {
  const { tasks, loading, loadError, reload, employeeName, updateTask, deleteTask, notify, canEditTask, canChangeStatus, canDeleteTask, projects, projectName } = useData();
  const { canManage } = useAuth();
  const [params, setParams] = useSearchParams();
  const project = params.get("project") || "";
  const [page, setPage] = useState(1);
  const PAGE = 8;
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("due");
  const [toDelete, setToDelete] = useState(null);
  const [showSummarizer, setShowSummarizer] = useState(false);

  const rows = useMemo(() => {
    const text = q.trim().toLowerCase();
    return tasks
      .filter((t) => (status === "All" || t.status === status) && (priority === "All" || t.priority === priority) && (!project || t.project === project))
      .filter((t) => !text || t.title.toLowerCase().includes(text) || employeeName(t.assigneeId).toLowerCase().includes(text))
      .sort((a, b) => (sort === "due" ? a.dueDate.localeCompare(b.dueDate) : sort === "priority" ? rank[b.priority] - rank[a.priority] : a.title.localeCompare(b.title)));
  }, [tasks, q, status, priority, sort, employeeName, project]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  useEffect(() => { setPage(1); }, [q, status, priority, sort, project]);

  const confirmDelete = async () => {
    try { await deleteTask(toDelete.id); notify("Task deleted"); } catch (err) { notify(err.friendlyMessage); }
    setToDelete(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Tasks</h1>
          <p className="mt-1 text-ink/70">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} {canManage ? "you can see" : "assigned to you"}. You can change the status right here in the list.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowSummarizer((s) => !s)}><Sparkles size={16} /> AI Summarizer</Button>
          {canManage && <Button asChild variant="accent"><Link to="/app/tasks/new"><Plus size={16} /> Add task</Link></Button>}
        </div>
      </div>

      {showSummarizer && <div className="mt-6"><AiAutoSummarizer onClose={() => setShowSummarizer(false)} /></div>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select aria-label="Filter by project" value={project} onChange={(e) => (e.target.value ? setParams({ project: e.target.value }) : setParams({}))}>
          <option value="">All projects</option>{projects.map((pr) => <option key={pr.id} value={pr.id}>{pr.name}</option>)}
        </Select>
        <Input placeholder="Search by task or person" aria-label="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="All">All priorities</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </Select>
        <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="due">Sort by due date</option><option value="priority">Sort by priority</option><option value="title">Sort by name</option>
        </Select>
      </div>

      {loadError && <p role="alert" className="mt-4 text-sm text-danger">{loadError} <button className="font-semibold underline" onClick={reload}>Try again</button></p>}
      {loading && <p className="mt-6 text-ink/60">Loading tasks…</p>}
      {!loading && rows.length === 0 ? (
        <Card className="mt-6 border-dashed p-8 text-center text-ink/65">
          {tasks.length === 0 ? (canManage ? <>No tasks yet. <Link to="/app/tasks/new" className="font-semibold text-brand underline">Add your first task</Link>.</> : "No tasks are assigned to you yet.") : "No tasks match these filters."}
        </Card>
      ) : (
        <Card className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line bg-paper text-ink/65">
              <tr><th className="px-4 py-3 font-medium">Task</th><th className="px-4 py-3 font-medium">Assigned to</th><th className="px-4 py-3 font-medium">Priority</th><th className="px-4 py-3 font-medium">Due date</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((t) => {
                const overdue = t.status !== "Completed" && t.dueDate < todayISO();
                return (
                  <tr key={t.id} className="align-top">
                    <td className="max-w-xs px-4 py-3">
                      <div className="flex items-start gap-3">
                        {t.attachmentUrl && <a href={t.attachmentUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open picture of ${t.title}`}><img src={thumb(t.attachmentUrl, 80)} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" /></a>}
                        <div><Link to={`/app/tasks/${t.id}`} className={t.status === "Completed" ? "font-semibold line-through opacity-60 hover:underline" : "font-semibold hover:underline"}>{t.title}</Link><p className="line-clamp-1 text-ink/55">{t.description}</p>{t.project && <p className="text-xs text-brand">{projectName(t.project)}</p>}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{employeeName(t.assigneeId)}</td>
                    <td className="px-4 py-3"><Badge variant={prioBadge[t.priority]}>{t.priority}</Badge></td>
                    <td className="whitespace-nowrap px-4 py-3">{t.dueDate} {overdue && <Badge variant="bad" className="ml-1">Overdue</Badge>}</td>
                    <td className="px-4 py-3">
                      {!canChangeStatus(t) ? <Badge>{t.status}</Badge> : <Select aria-label={`Status of ${t.title}`} className="h-8 w-36" value={t.status} onChange={async (e) => { try { await updateTask(t.id, { status: e.target.value }); notify("Status updated"); } catch (err) { notify(err.friendlyMessage); } }}>
                        {STATUSES.map((s) => <option key={s}>{s}</option>)}
                      </Select>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {canEditTask(t) && <Button asChild size="sm" variant="ghost"><Link to={`/app/tasks/${t.id}/edit`} aria-label={`Edit ${t.title}`}><Pencil size={14} /> Edit</Link></Button>}
                      {canDeleteTask(t) && <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(t)} aria-label={`Delete ${t.title}`}><Trash2 size={14} /> Delete</Button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
      {rows.length > PAGE && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink/65">
          <span>{rows.length} tasks</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((x) => x - 1)} aria-label="Previous page"><ChevronLeft size={14} /></Button>
            <span>Page {page} of {pages}</span>
            <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((x) => x + 1)} aria-label="Next page"><ChevronRight size={14} /></Button>
          </div>
        </div>
      )}

      <ConfirmDialog open={!!toDelete} title="Delete this task?" message={toDelete ? `"${toDelete.title}" will be deleted and cannot be brought back.` : ""} onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
}
