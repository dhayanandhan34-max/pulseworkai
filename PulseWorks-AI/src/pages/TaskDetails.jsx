import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, FolderKanban, Pencil, Send, Trash2, User } from "lucide-react";
import { useState } from "react";
import AiSummary from "@/components/AiSummary";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useData } from "@/context/DataContext";
import { Textarea } from "@/components/ui/input";
import { addComment } from "@/services/taskService";
import { timeAgo, todayISO } from "@/lib/utils";

const prioBadge = { High: "bad", Medium: "warn", Low: "neutral" };

// READ one task: all its details on one page
export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, loading, employeeName, canEditTask, canDeleteTask, deleteTask, notify, projectName, replaceTask } = useData();
  const [confirm, setConfirm] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const task = tasks.find((t) => t.id === id);

  if (loading) return <p className="py-10 text-center text-ink/60">Loading…</p>;
  if (!task) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <h1 className="text-2xl font-bold">We can't find that task</h1>
        <p className="mt-2 text-ink/70">It may have been deleted.</p>
        <Button asChild className="mt-5"><Link to="/app/tasks">Back to tasks</Link></Button>
      </div>
    );
  }

  const overdue = task.status !== "Completed" && task.dueDate < todayISO();
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try { replaceTask(await addComment(task.id, text.trim())); setText(""); }
    catch (err) { notify(err.friendlyMessage); }
    finally { setSending(false); }
  };
  const remove = async () => {
    try { await deleteTask(task.id); notify("Task deleted"); navigate("/app/tasks"); }
    catch (e) { notify(e.friendlyMessage); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/app/tasks" className="mb-4 inline-flex items-center gap-1 text-sm text-ink/60 hover:text-brand"><ArrowLeft size={15} /> Back to tasks</Link>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={prioBadge[task.priority]}>{task.priority} priority</Badge>
            <Badge variant={task.status === "Completed" ? "good" : "neutral"}>{task.status}</Badge>
            {overdue && <Badge variant="bad">Overdue</Badge>}
          </div>
          <CardTitle className="mt-2 text-2xl">{task.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="whitespace-pre-line text-ink/80">{task.description}</p>
          <AiSummary task={task} />
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-2"><User size={18} className="mt-0.5 text-brand" /><div><dt className="text-sm text-ink/55">Assigned to</dt><dd className="font-semibold">{employeeName(task.assigneeId)}</dd></div></div>
            {task.project && <div className="flex items-start gap-2"><FolderKanban size={18} className="mt-0.5 text-brand" /><div><dt className="text-sm text-ink/55">Project</dt><dd className="font-semibold">{projectName(task.project) || "Project"}</dd></div></div>}
            <div className="flex items-start gap-2"><CalendarDays size={18} className="mt-0.5 text-brand" /><div><dt className="text-sm text-ink/55">Due date</dt><dd className="font-semibold">{task.dueDate}</dd></div></div>
          </dl>
          {task.attachmentUrl && (
            <a href={task.attachmentUrl} target="_blank" rel="noopener noreferrer">
              <img src={task.attachmentUrl} alt={`Picture for ${task.title}`} className="max-h-80 rounded-lg border border-line object-contain" />
            </a>
          )}
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <Button asChild variant="accent"><Link to={`/app/tasks/${task.id}/edit`}><Pencil size={15} /> {canEditTask(task) ? "Edit task" : "Update status"}</Link></Button>
            {canDeleteTask(task) && <Button variant="ghost" className="text-danger" onClick={() => setConfirm(true)}><Trash2 size={15} /> Delete</Button>}
          </div>
          <section className="border-t border-line pt-4">
            <h2 className="font-bold">Comments</h2>
            <ul className="mt-3 space-y-3">
              {(task.comments ?? []).length === 0 && <li className="text-sm text-ink/55">No comments yet.</li>}
              {(task.comments ?? []).map((c) => <li key={c.id} className="rounded-lg bg-paper px-3 py-2 text-sm"><p className="font-semibold">{c.userName} <span className="text-xs font-normal text-ink/50">{timeAgo(c.createdAt)}</span></p><p className="whitespace-pre-line text-ink/80">{c.text}</p></li>)}
            </ul>
            <form onSubmit={send} className="mt-3 flex gap-2">
              <Textarea aria-label="Write a comment" placeholder="Write an update or comment…" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} className="min-h-[44px]" />
              <Button type="submit" disabled={sending || !text.trim()} aria-label="Send comment"><Send size={15} /></Button>
            </form>
          </section>
        </CardContent>
      </Card>
      <ConfirmDialog open={confirm} title="Delete this task?" message={`"${task.title}" will be deleted and cannot be brought back.`} onConfirm={remove} onCancel={() => setConfirm(false)} />
    </div>
  );
}
