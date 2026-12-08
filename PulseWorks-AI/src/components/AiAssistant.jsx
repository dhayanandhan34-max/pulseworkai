import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, Trash2, X } from "lucide-react";
import { useAiStatus } from "@/hooks/useAiStatus";
import { askAssistant } from "@/services/aiService";
import { useCooldown } from "@/hooks/useCooldown";
import { AI_MAX_MESSAGE, cleanAiText } from "@/lib/aiSafe";
import { cn } from "@/lib/utils";

const ideas = ["What should I do first?", "Which tasks are late?", "Who has the least work?", "Write a short update for my team"];

// Floating assistant that is available on every page inside the app.
// It reads the team's tasks on the server and answers in plain words.
export default function AiAssistant() {
  const ai = useAiStatus();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const { left: wait, fromError } = useCooldown();
  const max = ai.limits?.maxMessage || AI_MAX_MESSAGE;
  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Other parts of the app (like the dashboard) can open the assistant
  useEffect(() => {
    const openIt = () => setOpen(true);
    window.addEventListener("pulseworks:open-ai", openIt);
    return () => window.removeEventListener("pulseworks:open-ai", openIt);
  }, []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (question) => {
    const message = cleanAiText(question ?? text, max);
    if (!message || busy || wait > 0) return;
    const history = msgs.filter((m) => !m.error).slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: message }].slice(-30)); // keep the chat short
    setText(""); setBusy(true);
    try {
      const { reply } = await askAssistant(message, history);
      setMsgs((m) => [...m, { role: "assistant", text: reply }]);
    } catch (e) {
      fromError(e);
      setMsgs((m) => [...m, { role: "assistant", text: e.friendlyMessage || "Something went wrong. Please try again.", error: true }]);
    } finally { setBusy(false); }
  };

  return (
    <>
      {open && (
        <section role="dialog" aria-label="PulseWorks AI assistant"
          className="fixed bottom-24 right-4 z-50 flex h-[min(34rem,72vh)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl sm:right-6 sm:w-[24rem]">
          <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
            <div className="flex items-center gap-2"><Sparkles size={18} /><h2 className="text-base font-bold">AI assistant</h2></div>
            <div className="flex items-center gap-1">
              {msgs.length > 0 && <button onClick={() => setMsgs([])} className="rounded p-1.5 hover:bg-white/15" aria-label="Clear chat"><Trash2 size={16} /></button>}
              <button onClick={() => setOpen(false)} className="rounded p-1.5 hover:bg-white/15" aria-label="Close assistant"><X size={18} /></button>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4" aria-live="polite">
            <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm shadow-sm ring-1 ring-line">
              Hi! Ask me about your team's tasks. I can tell you what is late, what to do first, or who has room.
            </p>
            {!ai.loading && !ai.enabled && (
              <p className="rounded-lg bg-sun/30 px-3 py-2 text-sm">The assistant is switched off. The admin needs to add the Gemini key to the backend.</p>
            )}
            {msgs.length === 0 && ai.enabled && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ideas.map((i) => (
                  <button key={i} onClick={() => send(i)} className="rounded-full border border-brand/30 bg-white px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand-tint">{i}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <p key={i} className={cn("bubble-in max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm",
                m.role === "user" ? "ml-auto rounded-tr-sm bg-brand text-white" : "rounded-tl-sm bg-white shadow-sm ring-1 ring-line",
                m.error && "bg-danger/10 text-danger ring-danger/30")}>{m.text}</p>
            ))}
            {busy && <p className="bubble-in w-fit rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-ink/60 shadow-sm ring-1 ring-line" role="status">Thinking…</p>}
            <div ref={endRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 border-t border-line bg-white p-3">
            <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={max} disabled={!ai.enabled}
              placeholder={ai.enabled ? "Ask about your tasks…" : "AI is switched off"} aria-label="Your question"
              className="h-10 flex-1 rounded-full border border-line bg-paper px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50" />
            <button type="submit" disabled={!text.trim() || busy || wait > 0 || !ai.enabled} aria-label="Send"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-soft disabled:opacity-40"><Send size={16} /></button>
          </form>
          <p className={cn("bg-white px-4 text-center text-[11px]", wait > 0 ? "pb-1 font-semibold text-danger" : "hidden")} role="status">
            Too many questions. You can ask again in {wait}s.
          </p>
          <p className="flex justify-between bg-white px-4 pb-2 text-[11px] text-ink/45">
            <span>Powered by Google Gemini. AI can make mistakes.</span>
            <span className={cn(text.length >= max * 0.9 && "font-semibold text-danger")}>{text.length}/{max}</span>
          </p>
        </section>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="fixed bottom-5 right-4 z-50 flex h-14 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white shadow-xl transition-colors hover:bg-brand-soft sm:right-6">
        <Sparkles size={18} /> Ask AI
      </button>
    </>
  );
}
