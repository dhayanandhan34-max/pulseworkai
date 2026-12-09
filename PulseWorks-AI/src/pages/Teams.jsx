import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Crown, Eye, FolderKanban, Plus, Trash2, UserMinus, UserPlus, Users } from "lucide-react";
import Avatar from "@/components/Avatar";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormField from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import * as teamApi from "@/services/teamService";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { ROLE_LABEL, teamSchema } from "@/lib/schemas";

function TeamForm({ team, people, onSave, onCancel }) {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(teamSchema),
    defaultValues: { name: team?.name ?? "", description: team?.description ?? "", leader: team?.leader?.id ?? "" },
  });
  const submit = async (v) => {
    try { await onSave({ name: v.name.trim(), description: (v.description || "").trim(), leader: v.leader || null }); }
    catch (x) { setError("root", { message: x.friendlyMessage || "Could not save team" }); }
  };
  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-xl">{team ? `Edit ${team.name}` : "New team"}</CardTitle></CardHeader>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="t-name" label="Team name" error={errors.name?.message}><Input id="t-name" aria-invalid={!!errors.name} {...register("name")} /></FormField>
          <FormField id="t-leader" label="Team leader" error={errors.leader?.message}>
            <Select id="t-leader" {...register("leader")}>
              <option value="">No leader yet</option>{people.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({ROLE_LABEL[p.role]})</option>)}
            </Select>
          </FormField>
          <div className="sm:col-span-2"><FormField id="t-desc" label="Description" error={errors.description?.message}><Input id="t-desc" aria-invalid={!!errors.description} {...register("description")} /></FormField></div>
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{errors.root.message}</p>}
        </CardContent>
        <CardFooter className="gap-3"><Button type="submit" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save team"}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></CardFooter>
      </form>
    </Card>
  );
}

// Teams: admins create/edit teams, choose leaders and add/remove members. Everyone else can view the teams they belong to.
export default function Teams() {
  const { isAdmin } = useAuth();
  const { people, notify } = useData();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | team
  const [toDelete, setToDelete] = useState(null);
  const [pick, setPick] = useState({}); // teamId -> userId chosen in the "add member" box
  const [details, setDetails] = useState(null); // expanded team details from GET /api/teams/:id
  const [detailsBusy, setDetailsBusy] = useState(false);

  const openDetails = async (teamId) => {
    if (details?.id === teamId) { setDetails(null); return; }
    setDetailsBusy(true);
    try { setDetails(await teamApi.fetchTeam(teamId)); }
    catch (e) { notify(e.friendlyMessage); }
    finally { setDetailsBusy(false); }
  };

  const load = useCallback(async () => {
    try { setTeams(await teamApi.fetchTeams()); setError(""); } catch (e) { setError(e.friendlyMessage); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const h = () => load(); window.addEventListener("pulseworks:live", h); return () => window.removeEventListener("pulseworks:live", h); }, [load]);

  const act = async (fn, msg) => { try { await fn(); notify(msg); await load(); } catch (e) { notify(e.friendlyMessage); } };
  const save = async (body) => {
    if (editing === "new") await teamApi.createTeam(body); else await teamApi.updateTeam(editing.id, body);
    notify("Team saved"); setEditing(null); load();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Teams</h1>
          <p className="mt-1 text-ink/70">{isAdmin ? "Create teams, pick leaders, and add or remove people." : "The teams you work with."}</p>
        </div>
        {isAdmin && <Button variant="accent" onClick={() => setEditing("new")}><Plus size={16} /> New team</Button>}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6">
        {editing && <TeamForm key={editing === "new" ? "new" : editing.id} team={editing === "new" ? null : editing} people={people} onSave={save} onCancel={() => setEditing(null)} />}
        {loading ? <p className="text-ink/60">Loading…</p> : teams.length === 0 ? <Card className="border-dashed p-8 text-center text-ink/65">No teams yet.</Card> : (
          <div className="grid gap-5 lg:grid-cols-2">
            {teams.map((t) => {
              const free = people.filter((p) => !t.members.some((m) => m.id === p.id));
              return (
                <Card key={t.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div><h2 className="flex items-center gap-2 text-lg font-bold"><Users size={18} className="text-brand" /> {t.name}</h2>{t.description && <p className="mt-1 text-sm text-ink/65">{t.description}</p>}</div>
                    <div className="flex">
                      <Button size="sm" variant="ghost" onClick={() => openDetails(t.id)} aria-label={`Details for ${t.name}`}><Eye size={14} /> {details?.id === t.id ? "Hide" : "Details"}</Button>
                      {isAdmin && <><Button size="sm" variant="ghost" onClick={() => setEditing(t)}>Edit</Button><Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(t)} aria-label={`Delete ${t.name}`}><Trash2 size={14} /></Button></>}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-ink/60">Leader: <strong>{t.leader?.fullName ?? "none"}</strong> · {t.members.length} {t.members.length === 1 ? "member" : "members"}</p>
                  {details?.id === t.id && (
                    <div className="mt-3 rounded-lg border border-brand/20 bg-brand-tint/30 p-3 text-sm">
                      <p className="flex items-center gap-1.5 font-semibold text-brand-deep"><FolderKanban size={14} /> Assigned projects</p>
                      {detailsBusy ? <p className="mt-1 text-xs text-ink/60">Loading details…</p> : details.projects?.length ? (
                        <ul className="mt-1.5 flex flex-wrap gap-2">
                          {details.projects.map((p) => (
                            <li key={p.id}>
                              <Link to={`/app/tasks?project=${p.id}`} className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-0.5 text-xs font-medium hover:border-brand">
                                {p.name} <span className="text-ink/50">({p.status})</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="mt-1 text-xs text-ink/60">No projects linked to this team yet.</p>}
                    </div>
                  )}
                  <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                    {t.members.length === 0 && <li className="px-3 py-3 text-sm text-ink/55">No members yet.</li>}
                    {t.members.map((m) => (
                      <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                        <Avatar name={m.fullName} src={m.avatarUrl} size={30} />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{m.fullName}</p><p className="truncate text-xs text-ink/55">{m.email}</p></div>
                        {t.leader?.id === m.id && <Badge variant="warn"><Crown size={11} className="mr-1" /> Leader</Badge>}
                        {isAdmin && <Button size="sm" variant="ghost" className="text-danger" onClick={() => act(() => teamApi.removeMember(t.id, m.id), "Member removed")} aria-label={`Remove ${m.fullName}`}><UserMinus size={14} /></Button>}
                      </li>
                    ))}
                  </ul>
                  {isAdmin && (
                    <div className="mt-3 flex gap-2">
                      <Select aria-label={`Add a member to ${t.name}`} value={pick[t.id] ?? ""} onChange={(e) => setPick({ ...pick, [t.id]: e.target.value })}>
                        <option value="">Add a person…</option>{free.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                      </Select>
                      <Button disabled={!pick[t.id]} onClick={() => act(async () => { await teamApi.addMember(t.id, pick[t.id]); setPick({ ...pick, [t.id]: "" }); }, "Member added")}><UserPlus size={15} /> Add</Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmDialog open={!!toDelete} title="Delete this team?" message={toDelete ? `"${toDelete.name}" will be removed. Its members keep their accounts.` : ""} confirmLabel="Delete" onConfirm={() => { const t = toDelete; setToDelete(null); act(() => teamApi.deleteTeam(t.id), "Team deleted"); }} onCancel={() => setToDelete(null)} />
    </div>
  );
}
