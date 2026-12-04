import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Pencil, Trash2, User } from "lucide-react";
import { useState } from "react";
import AiSummary from "@/components/AiSummary";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useData } from "@/context/DataContext";
import { todayISO } from "@/lib/utils";

const prioBadge = { High: "bad", Medium: "warn", Low: "neutral" };

// READ one task: all its details on one page
export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, loading, employeeName, canEditTask, deleteTask, notify } = useData();
  const [confirm, setConfirm] = useState(false);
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
            <div className="flex items-start gap-2"><CalendarDays size={18} className="mt-0.5 text-brand" /><div><dt className="text-sm text-ink/55">Due date</dt><dd className="font-semibold">{task.dueDate}</dd></div></div>
          </dl>
          {task.attachmentUrl && (
            <a href={task.attachmentUrl} target="_blank" rel="noopener noreferrer">
              <img src={task.attachmentUrl} alt={`Picture for ${task.title}`} className="max-h-80 rounded-lg border border-line object-contain" />
            </a>
          )}
          {canEditTask(task) && (
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <Button asChild variant="accent"><Link to={`/app/tasks/${task.id}/edit`}><Pencil size={15} /> Edit task</Link></Button>
              <Button variant="ghost" className="text-danger" onClick={() => setConfirm(true)}><Trash2 size={15} /> Delete</Button>
            </div>
          )}
        </CardContent>
      </Card>
      <ConfirmDialog open={confirm} title="Delete this task?" message={`"${task.title}" will be deleted and cannot be brought back.`} onConfirm={remove} onCancel={() => setConfirm(false)} />
    </div>
  );
}
