import { useState } from "react";
import Avatar from "@/components/Avatar";
import ImagePicker from "@/components/ImagePicker";
import { useAuth } from "@/context/AuthContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CloudDownload, Pencil, Plus, Trash2 } from "lucide-react";
import FormField from "@/components/FormField";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useData } from "@/context/DataContext";
import { getUsers } from "@/services/mockService";
import { DEPARTMENTS, makeEmployeeSchema } from "@/lib/schemas";

const blank = { name: "", email: "", role: "", department: "", phone: "" };

function EmployeeForm({ initial, currentPhoto = "", otherEmails, onSave, onCancel, title }) {
  const [pic, setPic] = useState({ file: null, removed: false });
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(makeEmployeeSchema(otherEmails)),
    defaultValues: initial,
  });
  return (
    <Card className="mb-6">
      <CardHeader><CardTitle className="text-xl">{title}</CardTitle></CardHeader>
      <form onSubmit={handleSubmit((d) => onSave(d, pic))} noValidate>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField id="name" label="Full name" error={errors.name?.message}><Input id="name" aria-invalid={!!errors.name} {...register("name")} /></FormField>
          <FormField id="email" label="Email" error={errors.email?.message}><Input id="email" type="email" aria-invalid={!!errors.email} {...register("email")} /></FormField>
          <FormField id="role" label="Job title" error={errors.role?.message}><Input id="role" aria-invalid={!!errors.role} {...register("role")} /></FormField>
          <FormField id="department" label="Department" error={errors.department?.message}>
            <Select id="department" aria-invalid={!!errors.department} {...register("department")}>
              <option value="">Select department</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </Select>
          </FormField>
          <FormField id="phone" label="Mobile (optional)" error={errors.phone?.message}><Input id="phone" inputMode="numeric" placeholder="10 digits" aria-invalid={!!errors.phone} {...register("phone")} /></FormField>
          <div className="sm:col-span-2"><ImagePicker round label="Photo (optional)" currentUrl={currentPhoto} file={pic.file} removed={pic.removed} onChange={setPic} /></div>
        </CardContent>
        <CardFooter className="gap-3"><Button type="submit" variant="accent">Save</Button><Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button></CardFooter>
      </form>
    </Card>
  );
}

// Employees CRUD (saved in MongoDB) + add sample people from the demo server (Axios)
export default function Team() {
  const { isAdmin } = useAuth();
  const { employees, tasks, addEmployee, updateEmployee, deleteEmployee, importEmployees, notify } = useData();
  const [editing, setEditing] = useState(null); // null | "new" | employee
  const [toDelete, setToDelete] = useState(null);
  const [q, setQ] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");

  const people = employees.filter((e) => (e.name + e.role + e.department).toLowerCase().includes(q.toLowerCase()));
  const taskCount = (id) => tasks.filter((t) => t.assigneeId === id).length;
  const emailsExcept = (id) => employees.filter((e) => e.id !== id).map((e) => e.email.toLowerCase());

  const save = async (data, pic) => {
    const clean = { ...data, email: data.email.trim().toLowerCase() };
    try {
      if (editing === "new") { await addEmployee(clean, pic); notify("Person added"); }
      else { await updateEmployee(editing.id, clean, pic); notify("Details saved"); }
      setEditing(null);
    } catch (e) { notify(e.friendlyMessage || "Could not save"); }
  };

  const askDelete = (e) => {
    const n = taskCount(e.id);
    if (n > 0) notify(`${e.name} still owns ${n} task${n > 1 ? "s" : ""}. Give those tasks to someone else first.`);
    else setToDelete(e);
  };

  const importFromApi = async () => {
    setImporting(true); setImportError("");
    try {
      const users = await getUsers();
      const added = await importEmployees(users.map((u) => ({ name: u.name, email: u.email, role: "Team member", department: "Operations", phone: "" })));
      notify(added ? `${added} people added` : "These sample people are already added");
    } catch (e) { setImportError(e.friendlyMessage || e.message); }
    finally { setImporting(false); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-deep">Team</h1>
          <p className="mt-1 text-ink/70">{employees.length} people in your team. {isAdmin ? "You can add, change or remove people here." : "Only an admin can change the team."}</p>
        </div>
        {isAdmin && <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={importFromApi} disabled={importing}><CloudDownload size={16} /> {importing ? "Adding…" : "Add sample people"}</Button>
          <Button variant="accent" onClick={() => setEditing("new")}><Plus size={16} /> Add person</Button>
        </div>}
      </div>
      {importError && <p role="alert" className="mt-3 text-sm text-danger">{importError}</p>}

      <div className="mt-6">
        {isAdmin && editing && (
          <EmployeeForm currentPhoto={editing === "new" ? "" : editing.photoUrl} key={editing === "new" ? "new" : editing.id}
            title={editing === "new" ? "Add a person" : `Edit ${editing.name}`}
            initial={editing === "new" ? blank : { name: editing.name, email: editing.email, role: editing.role, department: editing.department, phone: editing.phone }}
            otherEmails={emailsExcept(editing === "new" ? null : editing.id)} onSave={save} onCancel={() => setEditing(null)} />
        )}
        <Input className="mb-4 sm:w-72" placeholder="Search by name, job or department" aria-label="Search team" value={q} onChange={(e) => setQ(e.target.value)} />
        {people.length === 0 ? <Card className="border-dashed p-8 text-center text-ink/65">{employees.length ? `Nobody matches "${q}".` : "Nobody here yet. Add the first person."}</Card> : (
          <Card className="divide-y divide-line">
            {people.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                <Avatar name={e.name} src={e.photoUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.name}</p>
                  <p className="truncate text-sm text-ink/60">{e.role} · {e.department} · {e.email}</p>
                </div>
                <p className="text-sm text-ink/60">{taskCount(e.id)} task{taskCount(e.id) === 1 ? "" : "s"}</p>
                {isAdmin && <div>
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(e); window.scrollTo(0, 0); }} aria-label={`Edit ${e.name}`}><Pencil size={14} /> Edit</Button>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => askDelete(e)} aria-label={`Delete ${e.name}`}><Trash2 size={14} /> Delete</Button>
                </div>}
              </div>
            ))}
          </Card>
        )}
      </div>
      <ConfirmDialog open={!!toDelete} title="Remove this person?" message={toDelete ? `${toDelete.name} will be removed from the team.` : ""} confirmLabel="Remove"
        onConfirm={async () => { try { await deleteEmployee(toDelete.id); notify("Person removed"); } catch (e) { notify(e.friendlyMessage); } setToDelete(null); }} onCancel={() => setToDelete(null)} />
    </div>
  );
}
