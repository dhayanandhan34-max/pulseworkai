import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import ImagePicker from "@/components/ImagePicker";
import { useData } from "@/context/DataContext";
import { useAiStatus } from "@/hooks/useAiStatus";
import { describeTask } from "@/services/aiService";
import { cleanAiText } from "@/lib/aiSafe";
import { useCooldown } from "@/hooks/useCooldown";
import { makeTaskSchema, PRIORITIES, STATUSES } from "@/lib/schemas";
import { todayISO } from "@/lib/utils";

const empty = { title: "", description: "", assigneeId: "", priority: "", dueDate: "", status: "", projectId: "" };

// Used by both "New task" and "Edit task" (React Hook Form + Zod).
export default function TaskForm({ defaultValues = empty, currentPicture = "", onSubmit, submitLabel, onCancel, allowPast = false, heading }) {
  const { people, projects } = useData();
  const [pic, setPic] = useState({ file: null, removed: false });
  const schema = useMemo(() => makeTaskSchema({ allowPast }), [allowPast]);
  const ai = useAiStatus();
  const [writing, setWriting] = useState(false);
  const [aiError, setAiError] = useState("");
  const { left: wait, fromError } = useCooldown();
  const { register, handleSubmit, reset, getValues, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const selectedProjectId = watch("projectId");
  const assignablePeople = useMemo(() => {
    if (!selectedProjectId) return people;
    const proj = projects.find((p) => p.id === selectedProjectId);
    if (!proj?.teams?.length) return people;
    const allowed = new Set(proj.teams.flatMap((t) => [t.leader, ...(t.members || [])].filter(Boolean).map((id) => String(id))));
    return people.filter((p) => allowed.has(p.id) || p.id === defaultValues?.assigneeId);
  }, [people, projects, selectedProjectId, defaultValues?.assigneeId]);

  // "Write it for me": the AI drafts a description from the title. The person can still edit it.
  const writeWithAi = async () => {
    const title = cleanAiText(getValues("title"), 80);
    setAiError("");
    if (wait > 0) return;
    if (title.length < 3) { setAiError("Write the task title first."); return; }
    setWriting(true);
    try {
      const { description } = await describeTask(title);
      setValue("description", description, { shouldValidate: true, shouldDirty: true });
    } catch (e) { fromError(e); setAiError(e.friendlyMessage || "The AI could not write it. Please try again."); }
    finally { setWriting(false); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{heading}</CardTitle>
        <CardDescription>Write clearly so the person knows what to do.</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit((d) => onSubmit(d, pic))} noValidate>
        <CardContent className="space-y-4">
          <FormField id="title" label="Task title" error={errors.title?.message}>
            <Input id="title" placeholder="e.g. Send revised quote to client" aria-invalid={!!errors.title} {...register("title")} />
          </FormField>
          <FormField id="description" label="Description" error={errors.description?.message}>
            <Textarea id="description" placeholder="What needs to be done?" aria-invalid={!!errors.description} {...register("description")} />
            {ai.enabled && (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="sm" variant="outline" onClick={writeWithAi} disabled={writing || wait > 0}>
                  <Sparkles size={14} /> {writing ? "Writing…" : wait > 0 ? `Wait ${wait}s` : "Write it for me"}
                </Button>
                {aiError && <span role="alert" className="text-sm text-danger">{aiError}</span>}
              </div>
            )}
          </FormField>
          <FormField id="assigneeId" label="Assigned to" error={errors.assigneeId?.message}>
            <Select id="assigneeId" aria-invalid={!!errors.assigneeId} {...register("assigneeId")}>
              <option value="">Choose a person</option>
              {assignablePeople.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.role})</option>)}
            </Select>
            {people.length === 0 && <p className="text-sm text-ink/60">Nobody to choose yet. <Link to="/app/accounts" className="font-semibold text-brand underline">Add users first</Link>.</p>}
            {people.length > 0 && assignablePeople.length === 0 && <p className="text-sm text-ink/60">This project's teams have no members yet. Add members to the project's team first.</p>}
          </FormField>
          <FormField id="projectId" label="Project (optional)" error={errors.projectId?.message}>
            <Select id="projectId" {...register("projectId")}>
              <option value="">No project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="priority" label="Priority" error={errors.priority?.message}>
              <Select id="priority" aria-invalid={!!errors.priority} {...register("priority")}>
                <option value="">Choose priority</option>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </Select>
            </FormField>
            <FormField id="status" label="Status" error={errors.status?.message}>
              <Select id="status" aria-invalid={!!errors.status} {...register("status")}>
                <option value="">Choose status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </FormField>
          </div>
          <FormField id="dueDate" label="Due date" error={errors.dueDate?.message}>
            <Input id="dueDate" type="date" min={allowPast ? undefined : todayISO()} aria-invalid={!!errors.dueDate} {...register("dueDate")} />
          </FormField>
          <ImagePicker label="Picture (optional)" currentUrl={currentPicture} file={pic.file} removed={pic.removed} onChange={setPic} />
        </CardContent>
        <CardFooter className="gap-3">
          <Button type="submit" size="lg" variant="accent" disabled={isSubmitting}>{isSubmitting ? "Saving…" : submitLabel}</Button>
          {onCancel
            ? <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            : <Button type="button" variant="ghost" onClick={() => { reset(empty); setPic({ file: null, removed: false }); }}>Clear form</Button>}
        </CardFooter>
      </form>
    </Card>
  );
}
