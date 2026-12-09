import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormField from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import * as projectApi from "@/services/projectService";
import * as teamApi from "@/services/teamService";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { PROJECT_STATUSES, projectSchema } from "@/lib/schemas";
import { todayISO } from "@/lib/utils";

const statusBadge = { Planning: "neutral", Active: "good", "On Hold": "warn", Completed: "good" };

export function ProgressBar({ value }) {
  return <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} /></div>;
}

function ProjectForm({ project, teams, managers, isAdmin, onSave, onCancel }) {
  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? "",
      description: project?.description ?? "",
      startDate: project?.startDate ?? todayISO(),
      endDate: project?.endDate ?? "",
      status: project?.status ?? "Planning",
      manager: project?.manager?.id ?? "",
      teams: project?.teams?.map((t) => t.id) ?? [],
    },
  });
  const selectedTeams = watch("teams") || [];
  const toggleTeam = (id) => {
    const next = selectedTeams.includes(id) ? selectedTeams.filter((t) => t !== id) : [...selectedTeams, id];
    setValue("teams", next, { shouldDirty: true });
  };

  const submit = async (v) => {
    try {
      await onSave({
        name: v.name.trim(),
        description: (v.description || "").trim(),
        startDate: v.startDate,
        endDate: v.endDate,
        status: v.status,
        teams: v.teams || [],
        ...(isAdmin ? { manager: v.manager || null } : {}),
      });
    } catch (err) {
      setError("root", { message: err.friendlyMessage || "Could not save project" });
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-xl">{project ? `Edit ${project.name}` : "New project"}</CardTitle></CardHeader>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="p-name" label="Project name" error={errors.name?.message}><Input id="p-name" aria-invalid={!!errors.name} {...register("name")} /></FormField>
          <FormField id="p-status" label="Status" error={errors.status?.message}><Select id="p-status" {...register("status")}>{PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></FormField>
          <FormField id="p-start" label="Start date" error={errors.startDate?.message}><Input id="p-start" type="date" aria-invalid={!!errors.startDate} {...register("startDate")} /></FormField>
          <FormField id="p-end" label="End date" error={errors.endDate?.message}><Input id="p-end" type="date" aria-invalid={!!errors.endDate} {...register("endDate")} /></FormField>
          {isAdmin && <FormField id="p-manager" label="Project manager"><Select id="p-manager" {...register("manager")}><option value="">No manager yet</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}</Select></FormField>}
          <div className="sm:col-span-2"><FormField id="p-desc" label="Description" error={errors.description?.message}><Textarea id="p-desc" aria-invalid={!!errors.description} {...register("description")} /></FormField></div>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium">Teams on this project</legend>
            {teams.length === 0 ? <p className="text-sm text-ink/55">No teams exist yet.</p> : <div className="flex flex-wrap gap-2">{teams.map((t) => (
              <label key={t.id} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${selectedTeams.includes(t.id) ? "border-brand bg-brand-tint font-semibold text-brand-deep" : "border-line bg-white text-ink/70"}`}>
                <input type="checkbox" className="sr-only" checked={selectedTeams.includes(t.id)} onChange={() => toggleTeam(t.id)} /> {t.name}
              </label>))}</div>}
          </fieldset>
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{errors.root.message}</p>}
        </CardContent>
        <CardFooter className="gap-3"><Button type="submit" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save project"}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></CardFooter>
      </form>
    </Card>
  );
}

// Projects: admins and managers create/manage them. Employees see the projects of their teams. Progress comes from task completion.
export default function Projects() {
  const { isAdmin, canManage, user } = useAuth();
  const { people, notify, reloadQuiet } = useData();
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [teams, setTeams] = useState([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const managers = people.filter((p) => p.role === "manager" || p.role === "admin");

  const load = useCallback(async () => {
    try { setData(await projectApi.fetchProjects({ q: q || undefined, status: status || undefined, page, limit: 6 })); setError(""); }
    catch (e) { setError(e.friendlyMessage); } finally { setLoading(false); }
  }, [q, status, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { setPage(1); }, [q, status]);
  useEffect(() => { if (canManage) teamApi.fetchTeams().then(setTeams).catch(() => {}); }, [canManage]);
  useEffect(() => { const h = () => load(); window.addEventListener("pulseworks:live", h); return () => window.removeEventListener("pulseworks:live", h); }, [load]);

  const save = async (body) => {
    if (editing === "new") await projectApi.createProject(body); else await projectApi.updateProject(editing.id, body);
    notify("Project saved"); setEditing(null); reloadQuiet(); load();
  };
  const remove = async () => {
    try { await projectApi.deleteProject(toDelete.id); notify("Project deleted"); reloadQuiet(); load(); } catch (e) { notify(e.friendlyMessage); }
    setToDelete(null);
  };
  const mayEdit = (p) => isAdmin || (canManage && (p.manager?.id === user.id || p.createdBy === user.id));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Projects</h1>
          <p className="mt-1 text-ink/70">{canManage ? "Plan projects, give them to teams, and watch the progress." : "The projects your teams work on."}</p>
        </div>
        {canManage && <Button variant="accent" onClick={() => setEditing("new")}><Plus size={16} /> New project</Button>}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Input placeholder="Search projects" aria-label="Search projects" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6">
        {editing && <ProjectForm key={editing === "new" ? "new" : editing.id} project={editing === "new" ? null : editing} teams={teams} managers={managers} isAdmin={isAdmin} onSave={save} onCancel={() => setEditing(null)} />}
        {loading ? <p className="text-ink/60">Loading…</p> : data.items.length === 0 ? <Card className="border-dashed p-8 text-center text-ink/65">No projects to show.</Card> : (
          <div className="grid gap-5 lg:grid-cols-2">
            {data.items.map((p) => (
              <Card key={p.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="text-lg font-bold">{p.name}</h2><p className="text-sm text-ink/60">{p.startDate} → {p.endDate}</p></div>
                  <Badge variant={statusBadge[p.status]}>{p.status}</Badge>
                </div>
                {p.description && <p className="mt-2 line-clamp-2 text-sm text-ink/70">{p.description}</p>}
                <p className="mt-3 text-sm text-ink/60">Manager: <strong>{p.manager?.fullName ?? "none"}</strong> · Teams: {p.teams.length ? p.teams.map((t) => t.name).join(", ") : "none"}</p>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-ink/60"><span>Progress</span><span>{p.doneCount}/{p.taskCount} tasks · {p.progress}%</span></div>
                  <ProgressBar value={p.progress} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  <Button asChild size="sm" variant="outline"><Link to={`/app/tasks?project=${p.id}`}>View tasks</Link></Button>
                  {mayEdit(p) && <Button size="sm" variant="ghost" onClick={() => { setEditing(p); window.scrollTo(0, 0); }}><Pencil size={14} /> Edit</Button>}
                  {isAdmin && <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(p)}><Trash2 size={14} /> Delete</Button>}
                </div>
              </Card>
            ))}
          </div>
        )}
        <div className="mt-4 flex items-center justify-between text-sm text-ink/65">
          <span>{data.total} {data.total === 1 ? "project" : "projects"}</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((x) => x - 1)} aria-label="Previous page"><ChevronLeft size={14} /></Button>
            <span>Page {data.page} of {data.pages}</span>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage((x) => x + 1)} aria-label="Next page"><ChevronRight size={14} /></Button>
          </div>
        </div>
      </div>
      <ConfirmDialog open={!!toDelete} title="Delete this project?" message={toDelete ? `"${toDelete.name}" will be deleted. Its tasks stay, without a project.` : ""} confirmLabel="Delete" onConfirm={remove} onCancel={() => setToDelete(null)} />
    </div>
  );
}
