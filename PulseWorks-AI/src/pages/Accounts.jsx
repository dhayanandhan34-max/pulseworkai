import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, ChevronRight, Pencil, Plus, Power, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormField from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import * as userApi from "@/services/userService";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { ROLES, ROLE_LABEL } from "@/lib/schemas";

const roleBadge = { admin: "bad", manager: "warn", employee: "neutral" };
const makeSchema = (isNew) => z.object({
  fullName: z.string().trim().min(3, "Use at least 3 characters"),
  email: z.string().trim().min(1, "Enter an email").email("That email doesn't look right"),
  role: z.enum(ROLES),
  password: z.string().refine((v) => (isNew ? v.length >= 8 : v === "" || v.length >= 8), "Use at least 8 characters")
    .refine((v) => v === "" || (/[A-Za-z]/.test(v) && /\d/.test(v)), "Use at least one letter and one number"),
});

function UserForm({ user, onSave, onCancel }) {
  const isNew = !user;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(makeSchema(isNew)),
    defaultValues: { fullName: user?.fullName ?? "", email: user?.email ?? "", role: user?.role ?? "employee", password: "" },
  });
  const submit = async (d) => {
    const body = { fullName: d.fullName, email: d.email, role: d.role };
    if (d.password) body.password = d.password; // leave empty to keep the old password
    try { await onSave(body); } catch (e) { setError("root", { message: e.friendlyMessage }); }
  };
  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-xl">{isNew ? "Add a user" : `Edit ${user.fullName}`}</CardTitle></CardHeader>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="u-name" label="Full name" error={errors.fullName?.message}><Input id="u-name" {...register("fullName")} /></FormField>
          <FormField id="u-email" label="Email" error={errors.email?.message}><Input id="u-email" type="email" {...register("email")} /></FormField>
          <FormField id="u-password" label={isNew ? "Password" : "New password (optional)"} error={errors.password?.message}><Input id="u-password" type="password" autoComplete="new-password" {...register("password")} /></FormField>
          <FormField id="u-role" label="Role"><Select id="u-role" {...register("role")}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select></FormField>
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{errors.root.message}</p>}
        </CardContent>
        <CardFooter className="gap-3"><Button type="submit" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></CardFooter>
      </form>
    </Card>
  );
}

// Admin only: create, read, update, delete, search, filter, page through, and activate/deactivate accounts.
export default function Accounts() {
  const { user: me } = useAuth();
  const { notify, reloadQuiet } = useData();
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | "new" | user
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try {
      setData(await userApi.fetchUserPage({ q: q || undefined, role: role || undefined, isActive: active || undefined, page, limit: 8 }));
      setError("");
    } catch (e) { setError(e.friendlyMessage); }
    finally { setLoading(false); }
  }, [q, role, active, page]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]); // small delay while typing
  useEffect(() => { setPage(1); }, [q, role, active]);
  useEffect(() => { const h = () => load(); window.addEventListener("pulseworks:live", h); return () => window.removeEventListener("pulseworks:live", h); }, [load]);

  const save = async (body) => {
    if (editing === "new") { await userApi.createUser(body); notify("User added"); }
    else { await userApi.updateUser(editing.id, body); notify("User saved"); }
    setEditing(null); reloadQuiet(); load();
  };
  const toggle = async (u) => {
    try { await userApi.setUserActive(u.id, !u.isActive); notify(u.isActive ? "Account deactivated" : "Account activated"); reloadQuiet(); load(); }
    catch (e) { notify(e.friendlyMessage); }
  };
  const remove = async () => {
    try { await userApi.deleteUser(toDelete.id); notify("User deleted"); reloadQuiet(); load(); }
    catch (e) { notify(e.friendlyMessage); }
    setToDelete(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Accounts</h1>
          <p className="mt-1 text-ink/70">Admins manage users and teams. Managers manage projects and tasks. Employees update their own tasks.</p>
        </div>
        <Button variant="accent" onClick={() => setEditing("new")}><Plus size={16} /> Add user</Button>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Input placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select>
        <Select aria-label="Filter by status" value={active} onChange={(e) => setActive(e.target.value)}><option value="">Active and inactive</option><option value="true">Active</option><option value="false">Inactive</option></Select>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6">
        {editing && <UserForm key={editing === "new" ? "new" : editing.id} user={editing === "new" ? null : editing} onSave={save} onCancel={() => setEditing(null)} />}
        {loading ? <p className="text-ink/60">Loading…</p> : data.items.length === 0 ? <Card className="border-dashed p-8 text-center text-ink/65">No users match these filters.</Card> : (
          <Card className="divide-y divide-line">
            {data.items.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                <Avatar name={u.fullName} src={u.avatarUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{u.fullName} {u.id === me.id && <span className="text-sm font-normal text-ink/50">(you)</span>}</p>
                  <p className="truncate text-sm text-ink/60">{u.email}</p>
                </div>
                <div className="flex gap-2"><Badge variant={roleBadge[u.role]}>{ROLE_LABEL[u.role]}</Badge><Badge variant={u.isActive ? "good" : "bad"}>{u.isActive ? "Active" : "Inactive"}</Badge></div>
                <div className="flex">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(u); window.scrollTo(0, 0); }} aria-label={`Edit ${u.fullName}`}><Pencil size={14} /> Edit</Button>
                  {u.id !== me.id && <>
                    <Button size="sm" variant="ghost" onClick={() => toggle(u)} aria-label={`${u.isActive ? "Deactivate" : "Activate"} ${u.fullName}`}><Power size={14} /> {u.isActive ? "Deactivate" : "Activate"}</Button>
                    <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(u)} aria-label={`Delete ${u.fullName}`}><Trash2 size={14} /> Delete</Button>
                  </>}
                </div>
              </div>
            ))}
          </Card>
        )}
        <div className="mt-4 flex items-center justify-between text-sm text-ink/65">
          <span>{data.total} {data.total === 1 ? "user" : "users"}</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft size={14} /></Button>
            <span>Page {data.page} of {data.pages}</span>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight size={14} /></Button>
          </div>
        </div>
      </div>
      <ConfirmDialog open={!!toDelete} title="Delete this user?" message={toDelete ? `${toDelete.fullName} will not be able to log in any more.` : ""} confirmLabel="Delete" onConfirm={remove} onCancel={() => setToDelete(null)} />
    </div>
  );
}
