import { Link, useNavigate, useParams } from "react-router-dom";
import TaskForm from "@/components/TaskForm";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { STATUSES } from "@/lib/schemas";
import { useData } from "@/context/DataContext";

// UPDATE
export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, loading, updateTask, notify, employeeName, canEditTask, canChangeStatus } = useData();
  const [status, setStatus] = useState(null);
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

  // Employees can only change the status of their own tasks
  if (!canEditTask(task) && canChangeStatus(task)) {
    const value = status ?? task.status;
    const save = async () => {
      try { await updateTask(id, { status: value }); notify("Status updated"); navigate(`/app/tasks/${id}`); }
      catch (e) { notify(e.friendlyMessage || "Could not save"); }
    };
    return (
      <div className="mx-auto max-w-md">
        <Card>
          <CardHeader><CardTitle>{task.title}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-ink/70">You can change the status of tasks assigned to you.</p>
            <Select aria-label="Status" value={value} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
            <div className="flex gap-2"><Button variant="accent" onClick={save}>Save status</Button><Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button></div>
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!canEditTask(task)) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <h1 className="text-2xl font-bold">You can't change this task</h1>
        <p className="mt-2 text-ink/70">Only an admin or the manager of the task can change it.</p>
        <Button asChild className="mt-5"><Link to="/app/tasks">Back to tasks</Link></Button>
      </div>
    );
  }

  const { id: _id, createdBy: _c, createdAt: _ca, updatedAt: _u, attachmentUrl, project, comments: _cm, aiSummary: _a, aiSummaryAt: _aa, ...values } = task;
  values.projectId = project ?? "";
  const onSubmit = async (data, pic) => {
    console.log("Task updated:", { id, ...data, assignedEmployee: employeeName(data.assigneeId) });
    try { await updateTask(id, data, pic); notify("Changes saved"); navigate("/app/tasks"); }
    catch (e) { notify(e.friendlyMessage || "Could not save the changes"); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-extrabold text-brand-deep">Change task</h1>
      <TaskForm heading={task.title} defaultValues={values} currentPicture={attachmentUrl} allowPast submitLabel="Save changes" onSubmit={onSubmit} onCancel={() => navigate("/app/tasks")} />
    </div>
  );
}
