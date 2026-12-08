import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/button";
import SystemBanner from "@/components/SystemBanner";
import { useSystemStatus } from "@/hooks/useSystemStatus";

const links = [
  { to: "/#features", label: "Features" },
  { to: "/#assistant", label: "AI assistant" },
  { to: "/#how", label: "How it works" },
];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const [status] = useSystemStatus();
  return (
    <div className="flex min-h-screen flex-col">
      <SystemBanner appName="PulseWorks" environment={import.meta.env.MODE} status={status} />
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Logo />
          <ul className="hidden items-center gap-8 md:flex">
            {links.map((l) => <li key={l.label}><Link to={l.to} className="text-sm font-semibold text-ink/75 hover:text-brand">{l.label}</Link></li>)}
          </ul>
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="ghost"><Link to="/login">Login</Link></Button>
            <Button asChild variant="accent"><Link to="/register">Get started free</Link></Button>
          </div>
          <button className="rounded p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </button>
        </nav>
        {open && (
          <div className="space-y-1 border-t border-line px-5 pb-5 pt-3 md:hidden">
            {links.map((l) => <Link key={l.label} to={l.to} onClick={() => setOpen(false)} className="block py-2.5 font-semibold">{l.label}</Link>)}
            <div className="flex gap-2 pt-2">
              <Button asChild variant="outline" className="flex-1"><Link to="/login" onClick={() => setOpen(false)}>Login</Link></Button>
              <Button asChild variant="accent" className="flex-1"><Link to="/register" onClick={() => setOpen(false)}>Get started</Link></Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink/65">Simple task tracking for small teams. Give every job an owner and a date.</p>
          </div>
          <div>
            <p className="text-sm font-bold">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-ink/65">
              {links.map((l) => <li key={l.label}><Link to={l.to} className="hover:text-brand">{l.label}</Link></li>)}
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold">Account</p>
            <ul className="mt-3 space-y-2 text-sm text-ink/65">
              <li><Link to="/login" className="hover:text-brand">Login</Link></li>
              <li><Link to="/register" className="hover:text-brand">Register</Link></li>
              <li><Link to="/forgot-password" className="hover:text-brand">Forgot password</Link></li>
            </ul>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 text-xs text-ink/55">
          <span>© {new Date().getFullYear()} PulseWorks. Photos from <a className="underline" href="https://www.pexels.com" target="_blank" rel="noreferrer">Pexels</a>.</span>
          <SystemBanner variant="footer" appName="PulseWorks" environment={import.meta.env.MODE} status={status} />
        </div>
      </footer>
    </div>
  );
}
