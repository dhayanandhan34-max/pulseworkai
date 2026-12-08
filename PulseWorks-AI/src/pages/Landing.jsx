import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ClipboardList, Sparkles, UserPlus, Users, CalendarCheck, ListChecks, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import Photo from "@/components/Photo";
import { photos } from "@/lib/photos";
import { cn } from "@/lib/utils";

/* ---------- Hero card: tick the tasks and watch the bar move ---------- */
const starter = [
  { id: 1, text: "Send revised quote to client", who: "Meera", done: true },
  { id: 2, text: "Update the stock sheet", who: "Divya", done: false },
  { id: 3, text: "Call the new supplier", who: "Arjun", done: false },
];

function TodayCard() {
  const [items, setItems] = useState(starter);
  const done = items.filter((i) => i.done).length;
  const toggle = (id) => setItems((list) => list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  return (
    <div className="w-[19rem] rounded-2xl bg-white p-4 shadow-xl ring-1 ring-line sm:w-80">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-bold">Today</p>
        <p className="text-sm text-ink/60">{done} of {items.length} done</p>
      </div>
      <div className="mb-3 h-2 rounded-full bg-brand-tint" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={items.length}>
        <div className="h-2 rounded-full bg-brand transition-all duration-300" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.id}>
            <button onClick={() => toggle(i.id)} aria-pressed={i.done} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-paper">
              <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded border-2", i.done ? "border-brand bg-brand text-white" : "border-ink/30")}>
                {i.done && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-sm font-semibold", i.done && "text-ink/40 line-through")}>{i.text}</span>
                <span className="text-xs text-ink/50">{i.who}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 px-2 text-xs text-ink/50">{done === items.length ? "All done. Nice work." : "Try ticking one."}</p>
    </div>
  );
}

/* ---------- Feature tabs ---------- */
const tabs = [
  { id: "assign", label: "Assign work", icon: ClipboardList, photo: photos.assign,
    title: "Every task gets a person, a priority and a date",
    body: "You cannot save a task until it says who is doing it and when it is due. That one rule ends most of the 'I thought you had it' talks.",
    points: ["Short form, easy to fill in", "Clear messages if something is missing", "Edit or delete a task any time"] },
  { id: "team", label: "Know your team", icon: Users, photo: photos.team,
    title: "See who is busy and who has room",
    body: "The team page lists everyone with their open tasks, so the next job goes to the person who can really take it.",
    points: ["Add people with a name, role and photo", "Open tasks counted for each person", "Find anyone in a second"] },
  { id: "dates", label: "Meet deadlines", icon: CalendarCheck, photo: photos.dates,
    title: "Late work is easy to spot",
    body: "The dashboard puts the tasks that are due first at the top and marks late ones in red, so nothing slips by quietly.",
    points: ["Pending, in progress and finished at a glance", "Overdue count on the dashboard", "Works on laptop, tablet and phone"] },
];

function Features() {
  const [active, setActive] = useState(tabs[0].id);
  const t = tabs.find((x) => x.id === active);
  return (
    <section id="features" className="scroll-mt-16 bg-white py-20">
      <div className="mx-auto max-w-7xl px-5">
        <h2 className="max-w-2xl text-3xl font-extrabold leading-tight text-brand-deep sm:text-4xl">Everything a small team needs to keep work moving</h2>
        <div role="tablist" aria-label="Features" className="mt-8 flex flex-wrap gap-2">
          {tabs.map((x) => (
            <button key={x.id} role="tab" aria-selected={active === x.id} onClick={() => setActive(x.id)}
              className={cn("flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors",
                active === x.id ? "bg-brand text-white" : "bg-paper text-ink/75 ring-1 ring-line hover:bg-brand-tint")}>
              <x.icon size={16} /> {x.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" key={t.id} className="mt-8 grid items-center gap-10 lg:grid-cols-2">
          <Photo src={t.photo} alt="" className="h-72 w-full rounded-3xl sm:h-[26rem]" />
          <div>
            <h3 className="text-2xl font-extrabold sm:text-3xl">{t.title}</h3>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink/70">{t.body}</p>
            <ul className="mt-6 space-y-3">
              {t.points.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand"><Check size={14} strokeWidth={3} /></span>
                  <span className="font-medium">{p}</span>
                </li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-8"><Link to="/register">Try it with your team</Link></Button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- AI assistant demo: pick a question, get an example answer ---------- */
const demo = [
  { q: "What should I do first?", a: "Start with 'Fix login page on mobile'. It is high priority and already one day late. Then 'Send revised quote' is due on Friday." },
  { q: "Who has the least work?", a: "Karthik has 1 open task. Arjun has 9, so give the next new task to Karthik or Divya." },
  { q: "Write a short update for my team", a: "Hi team, 3 tasks are due this week and 1 is late. Arjun, please look at the login page first. Thanks everyone!" },
];

function AssistantDemo() {
  const [chat, setChat] = useState([]);
  const [typing, setTyping] = useState(false);
  const box = useRef(null);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [chat, typing]);

  const ask = (d) => {
    if (typing) return;
    setChat((c) => [...c, { from: "me", text: d.q }]);
    setTyping(true);
    timer.current = setTimeout(() => { setChat((c) => [...c, { from: "ai", text: d.a }]); setTyping(false); }, 900);
  };
  return (
    <div className="rounded-2xl bg-white text-ink shadow-2xl">
      <div className="flex items-center gap-2 rounded-t-2xl border-b border-line px-4 py-3">
        <Sparkles size={18} className="text-brand" /><p className="font-bold">AI assistant</p>
        <span className="ml-auto text-xs text-ink/50">Example</span>
      </div>
      <div ref={box} className="h-64 space-y-3 overflow-y-auto bg-paper px-4 py-4" aria-live="polite">
        {chat.length === 0 && <p className="text-sm text-ink/60">Pick a question below to see how it answers.</p>}
        {chat.map((m, i) => (
          <p key={i} className={cn("bubble-in max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm", m.from === "me" ? "ml-auto rounded-tr-sm bg-brand text-white" : "rounded-tl-sm bg-white shadow-sm ring-1 ring-line")}>{m.text}</p>
        ))}
        {typing && <p className="w-fit rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-sm text-ink/50 shadow-sm ring-1 ring-line">Thinking…</p>}
      </div>
      <div className="flex flex-wrap gap-2 rounded-b-2xl border-t border-line p-3">
        {demo.map((d) => (
          <button key={d.q} onClick={() => ask(d)} disabled={typing}
            className="flex items-center gap-1.5 rounded-full border border-brand/30 px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-tint disabled:opacity-50">
            <Send size={12} /> {d.q}
          </button>
        ))}
      </div>
    </div>
  );
}

const steps = [
  { icon: UserPlus, title: "Add your team", text: "Create your account, then add the people who work with you." },
  { icon: ListChecks, title: "Create a task", text: "Write what needs doing, choose a person, a priority and a due date." },
  { icon: CalendarCheck, title: "Follow it to done", text: "Open the dashboard to see what is pending, what is late and what is finished." },
];

export default function Landing() {
  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.08] text-brand-deep sm:text-5xl lg:text-6xl">
            Give every task an owner. Get the work done.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">
            PulseWorks helps small teams hand out work, set a date for each job and see what is late, all in one simple place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="accent"><Link to="/register">Get started free</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/login">Login</Link></Button>
          </div>
          <p className="mt-5 text-sm text-ink/55">Made for shops, clinics, agencies, school offices and home service teams.</p>
        </div>
        <div className="relative pb-10 sm:pb-0">
          <Photo src={photos.hero} alt="A team working together around a table with laptops" priority className="h-[26rem] w-full rounded-[2rem] sm:h-[34rem]" />
          <div className="absolute -bottom-0 left-3 sm:-bottom-6 sm:-left-8"><TodayCard /></div>
        </div>
      </section>

      <Features />

      {/* AI assistant */}
      <section id="assistant" className="scroll-mt-16 bg-brand py-20 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-2">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-sun"><Sparkles size={16} /> New</p>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">Ask your tasks a question</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-white/80">
              The AI assistant reads your team's tasks and answers in plain words. Ask what to do first, what is late, or who has time. It can also write a task description for you when you are in a hurry.
            </p>
            <ul className="mt-6 space-y-3 text-white/90">
              {["Answers from your real tasks", "Writes a short update you can send to the team", "Your own task text is never changed"].map((p) => (
                <li key={p} className="flex items-center gap-3"><Check size={18} className="text-sun" strokeWidth={3} />{p}</li>
              ))}
            </ul>
            <Button asChild size="lg" variant="accent" className="mt-8"><Link to="/register">Try the assistant</Link></Button>
          </div>
          <AssistantDemo />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-20">
        <h2 className="max-w-xl text-3xl font-extrabold leading-tight text-brand-deep sm:text-4xl">Up and running in three steps</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sun/40 text-brand-deep"><s.icon size={24} /></span>
              <h3 className="mt-5 text-xl font-bold"><span className="text-brand">{i + 1}.</span> {s.title}</h3>
              <p className="mt-2 leading-relaxed text-ink/70">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Closing banner */}
      <section className="px-5 pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem]">
          <Photo src={photos.cta} alt="" className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-deep/95 via-brand-deep/80 to-brand-deep/40" />
          <div className="relative px-8 py-16 sm:px-14 sm:py-20">
            <h2 className="max-w-xl text-3xl font-extrabold leading-tight text-white sm:text-4xl">Your team already knows how to work. Now everyone can see it.</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="accent"><Link to="/register">Get started free</Link></Button>
              <Button asChild size="lg" className="bg-white text-brand-deep hover:bg-white/90"><Link to="/login">Login</Link></Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
