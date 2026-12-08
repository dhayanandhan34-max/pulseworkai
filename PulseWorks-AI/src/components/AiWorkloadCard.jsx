import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAiStatus } from "@/hooks/useAiStatus";
import { summarizeWorkload } from "@/services/aiService";

// Dashboard card: one click gives a short overview of all open tasks.
export default function AiWorkloadCard() {
  const ai = useAiStatus();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true); setError("");
    try { setText((await summarizeWorkload()).summary); }
    catch (e) { setError(e.friendlyMessage || "The AI summary failed. Please try again."); }
    finally { setBusy(false); }
  };

  if (ai.loading) return null;

  return (
    <Card className="border-brand/20 bg-brand-tint/50">
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold text-brand"><Sparkles size={18} aria-hidden="true" /> AI overview of open work</h2>
            <p className="text-sm text-ink/65">A short summary of what is still open, what is late and what to do first.</p>
          </div>
          {ai.enabled && <Button variant="accent" onClick={run} disabled={busy}>{busy ? "Writing…" : text ? "Write again" : "Summarize my workload"}</Button>}
        </div>
        {!ai.enabled && <p className="text-sm text-ink/60">AI is switched off. The admin needs to add the Gemini key to the backend.</p>}
        {text && <p className="whitespace-pre-line text-ink/85" data-testid="ai-workload">{text}</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        {text && <p className="text-xs text-ink/50">Written by Google Gemini. AI can make mistakes.</p>}
      </CardContent>
    </Card>
  );
}
