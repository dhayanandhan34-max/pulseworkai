import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import FormField from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { useAiStatus } from "@/hooks/useAiStatus";
import { useCooldown } from "@/hooks/useCooldown";
import { cleanAiText } from "@/lib/aiSafe";
import { summarizeDescription } from "@/services/aiService";

// Task 14: AI Task Auto-Summarizer component calling POST /api/ai/summarize via Axios.
export default function AiAutoSummarizer({ onClose }) {
  const ai = useAiStatus();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { left: wait, fromError } = useCooldown();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const cleanDesc = cleanAiText(description, 1500);
    const cleanTitle = cleanAiText(title, 80);
    if (!cleanDesc) {
      setError("Please enter a task description to summarize.");
      return;
    }
    if (wait > 0 || busy) return;
    setBusy(true);
    try {
      const data = await summarizeDescription(cleanDesc, cleanTitle);
      setSummary(data.summary || "");
    } catch (err) {
      fromError(err);
      setError(err.friendlyMessage || "Could not generate summary. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-brand/25 bg-brand-tint/30">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg text-brand-deep">
            <Sparkles size={18} className="text-brand" /> AI Task Auto-Summarizer
          </CardTitle>
          <CardDescription>Paste a task description to generate a concise summary highlighting the main objective and key activities.</CardDescription>
        </div>
        {onClose && (
          <Button type="button" size="sm" variant="ghost" onClick={onClose} aria-label="Close AI Auto-Summarizer">
            <X size={16} />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {!ai.loading && !ai.enabled ? (
          <p className="text-sm text-ink/70">AI summarization is switched off. Ask the admin to set GEMINI_API_KEY on the backend.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3" noValidate>
            <FormField id="ai-sum-title" label="Task title (optional)">
              <Input
                id="ai-sum-title"
                placeholder="e.g. Launch Q3 customer onboarding flow"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
              />
            </FormField>
            <FormField id="ai-sum-desc" label="Task description" error={error}>
              <Textarea
                id="ai-sum-desc"
                placeholder="Paste or type the task details here..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1500}
                aria-invalid={!!error}
              />
            </FormField>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="accent" disabled={busy || wait > 0}>
                <Sparkles size={15} /> {busy ? "Summarizing…" : wait > 0 ? `Wait ${wait}s` : "Generate Summary"}
              </Button>
              {summary && (
                <Button type="button" variant="ghost" onClick={() => { setSummary(""); setError(""); }}>
                  Clear summary
                </Button>
              )}
            </div>
            {summary && (
              <div className="rounded-xl border border-brand/20 bg-white p-4" role="status">
                <p className="text-xs font-bold uppercase tracking-wide text-brand">Generated Summary</p>
                <p className="mt-1 text-sm text-ink/85">{summary}</p>
              </div>
            )}
          </form>
        )}
      </CardContent>
    </Card>
  );
}
