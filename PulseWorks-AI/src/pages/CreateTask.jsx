import { useNavigate } from "react-router-dom";
import TaskForm from "@/components/TaskForm";
import { useData } from "@/context/DataContext";

// CREATE
export default function CreateTask() {
  const navigate = useNavigate();
  const { addTask, notify, employeeName } = useData();

  const onSubmit = async (data, pic) => {
    console.log("New task submitted:", { ...data, assignedEmployee: employeeName(data.assigneeId) }); // required console output
    try { await addTask(data, pic); notify("Task added"); navigate("/app/tasks"); }
    catch (e) { notify(e.friendlyMessage || "Could not save the task"); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold text-brand-deep">Create New Task</h1>
      <p className="mb-6 mt-1 text-ink/70">Please fill in every box. The details you submit are also printed in the browser console (press F12).</p>
      <TaskForm heading="Task details" submitLabel="Create Task" onSubmit={onSubmit} />
    </div>
  );
}
