import { Link } from "react-router-dom";

// A person (the yellow head) and a tick (the body): someone owns the task and finishes it.
export function LogoMark({ size = 32, light = false }) {
  const box = light ? "#fff9f0" : "#0b6b5c";
  const tick = light ? "#0b6b5c" : "#ffffff";
  const head = light ? "#f0a010" : "#ffb52e";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={box} />
      <circle cx="16" cy="9.5" r="3.6" fill={head} />
      <path d="M7.5 18.5l6 6 11-11" fill="none" stroke={tick} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ to = "/", light = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="PulseWorks home">
      <LogoMark size={32} light={light} />
      <span className={`font-display text-xl tracking-tight ${light ? "text-paper" : "text-brand"}`}>
        Pulse<b className="font-bold">Works</b>
      </span>
    </Link>
  );
}
