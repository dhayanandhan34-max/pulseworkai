import { Link, useNavigate, useParams } from "react-router-dom";
import TaskForm from "@/components/TaskForm";
import { Button } from "@/components/ui/button";
import { useData } from "@/context/DataContext";

// UPDATE
export default function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tasks, loading, updateTask, notify, employeeName, canEditTask } = useData();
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

  if (!canEditTask(task)) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <h1 className="text-2xl font-bold">You can't change this task</h1>
        <p className="mt-2 text-ink/70">Only the person who created it, or an admin, can change it.</p>
        <Button asChild className="mt-5"><Link to="/app/tasks">Back to tasks</Link></Button>
      </div>
    );
  }

  const { id: _id, createdBy: _c, createdAt: _ca, updatedAt: _u, attachmentUrl, ...values } = task;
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
