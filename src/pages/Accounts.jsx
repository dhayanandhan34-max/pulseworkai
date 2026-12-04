import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import * as userApi from "@/services/userService";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";

const passwordRules = {
  minLength: { value: 8, message: "Use at least 8 characters" },
  validate: (v) => !v || (/[A-Za-z]/.test(v) && /\d/.test(v)) || "Use at least one letter and one number",
};

function UserForm({ user, onSave, onCancel }) {
  const isNew = !user;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { fullName: user?.fullName ?? "", email: user?.email ?? "", role: user?.role ?? "user", password: "" },
  });
  const submit = async (d) => {
    const body = { fullName: d.fullName.trim(), email: d.email.trim(), role: d.role };
    if (d.password) body.password = d.password; // leave empty to keep the old password
    try { await onSave(body); } catch (e) { setError("root", { message: e.friendlyMessage }); }
  };
  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-xl">{isNew ? "Add a user" : `Edit ${user.fullName}`}</CardTitle></CardHeader>
      <form onSubmit={handleSubmit(submit)} noValidate>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="u-name" label="Full name" error={errors.fullName?.message}>
            <Input id="u-name" {...register("fullName", { required: "Enter the full name", minLength: { value: 3, message: "Use at least 3 characters" } })} />
          </FormField>
          <FormField id="u-email" label="Email" error={errors.email?.message}>
            <Input id="u-email" type="email" {...register("email", { required: "Enter an email", pattern: { value: /^\S+@\S+\.\S+$/, message: "That email doesn't look right" } })} />
          </FormField>
          <FormField id="u-password" label={isNew ? "Password" : "New password (optional)"} error={errors.password?.message}>
            <Input id="u-password" type="password" autoComplete="new-password" {...register("password", { ...passwordRules, required: isNew ? "Choose a password" : false })} />
          </FormField>
          <FormField id="u-role" label="Role">
            <Select id="u-role" {...register("role")}><option value="user">User</option><option value="admin">Admin</option></Select>
          </FormField>
          {errors.root && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger sm:col-span-2">{errors.root.message}</p>}
        </CardContent>
        <CardFooter className="gap-3"><Button type="submit" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></CardFooter>
      </form>
    </Card>
  );
}

// Admin only: create, read, update and delete the people who can log in.
export default function Accounts() {
  const { user: me } = useAuth();
  const { notify } = useData();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // null | "new" | user
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    try { setUsers(await userApi.fetchUsers()); setError(""); }
    catch (e) { setError(e.friendlyMessage); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (body) => {
    if (editing === "new") { const u = await userApi.createUser(body); setUsers((l) => [...l, u]); notify("User added"); }
    else { const u = await userApi.updateUser(editing.id, body); setUsers((l) => l.map((x) => (x.id === u.id ? u : x))); notify("User saved"); }
    setEditing(null);
  };
  const remove = async () => {
    try { await userApi.deleteUser(toDelete.id); setUsers((l) => l.filter((x) => x.id !== toDelete.id)); notify("User deleted"); }
    catch (e) { notify(e.friendlyMessage); }
    setToDelete(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Accounts</h1>
          <p className="mt-1 text-ink/70">Everyone who can log in. Admins can change the team and every task. Users can only change their own tasks.</p>
        </div>
        <Button variant="accent" onClick={() => setEditing("new")}><Plus size={16} /> Add user</Button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      <div className="mt-6">
        {editing && <UserForm key={editing === "new" ? "new" : editing.id} user={editing === "new" ? null : editing} onSave={save} onCancel={() => setEditing(null)} />}
        {loading ? <p className="text-ink/60">Loading…</p> : (
          <Card className="divide-y divide-line">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                <Avatar name={u.fullName} src={u.avatarUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{u.fullName} {u.id === me.id && <span className="text-sm font-normal text-ink/50">(you)</span>}</p>
                  <p className="truncate text-sm text-ink/60">{u.email} · {u.role === "admin" ? "Admin" : "User"}</p>
                </div>
                <div>
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(u); window.scrollTo(0, 0); }} aria-label={`Edit ${u.fullName}`}><Pencil size={14} /> Edit</Button>
                  {u.id !== me.id && <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(u)} aria-label={`Delete ${u.fullName}`}><Trash2 size={14} /> Delete</Button>}
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
      <ConfirmDialog open={!!toDelete} title="Delete this user?" message={toDelete ? `${toDelete.fullName} will not be able to log in any more.` : ""} confirmLabel="Delete" onConfirm={remove} onCancel={() => setToDelete(null)} />
    </div>
  );
}
