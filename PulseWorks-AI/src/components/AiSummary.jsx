import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAiStatus } from "@/hooks/useAiStatus";
import { useData } from "@/context/DataContext";
import { summarizeTask } from "@/services/aiService";

// Shows the AI summary of one task. If the task has none yet, it is written automatically (once).
export default function AiSummary({ task }) {
  const ai = useAiStatus();
  const { replaceTask } = useData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const triedFor = useRef(null); // so a failure does not trigger an endless retry loop

  const run = useCallback(async (refresh = false) => {
    setBusy(true); setError("");
    try {
      const data = await summarizeTask(task.id, refresh);
      replaceTask(data.task);
    } catch (e) {
      setError(e.friendlyMessage || "The AI summary failed. Please try again.");
    } finally { setBusy(false); }
  }, [task.id, replaceTask]);

  // Auto-summarize: once per task, when the AI is on and the task has no summary yet
  useEffect(() => {
    if (ai.loading || !ai.enabled || task.aiSummary || triedFor.current === task.id) return;
    triedFor.current = task.id;
    run(false);
  }, [ai.loading, ai.enabled, task.id, task.aiSummary, run]);

  if (ai.loading) return null;

  return (
    <Card className="border-brand/20 bg-brand-tint/40">
      <CardContent className="space-y-2 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-brand"><Sparkles size={16} aria-hidden="true" /> AI summary</h2>
          {ai.enabled && (
            <Button size="sm" variant="ghost" onClick={() => run(true)} disabled={busy} aria-label="Write a new AI summary">
              <RefreshCw size={14} className={busy ? "animate-spin" : ""} /> {task.aiSummary ? "Write again" : "Summarize"}
            </Button>
          )}
        </div>

        {!ai.enabled && <p className="text-sm text-ink/60">AI summaries are switched off. The admin needs to add the Gemini key to the backend.</p>}
        {ai.enabled && busy && !task.aiSummary && <p className="text-sm text-ink/60" role="status">Writing a short summary…</p>}
        {task.aiSummary && <p className="text-ink/85" data-testid="ai-summary">{task.aiSummary}</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {task.aiSummary && (
          <p className="text-xs text-ink/50">
            Written by Google Gemini{task.aiSummaryAt ? ` on ${new Date(task.aiSummaryAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}. AI can make mistakes, so check the task itself.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
