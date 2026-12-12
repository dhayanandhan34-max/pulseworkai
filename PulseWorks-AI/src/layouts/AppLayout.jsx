import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Logo from "@/components/Logo";
import SystemBanner from "@/components/SystemBanner";
import { useSystemStatus } from "@/hooks/useSystemStatus";
import Avatar from "@/components/Avatar";
import AiAssistant from "@/components/AiAssistant";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import NotificationBell from "@/components/NotificationBell";
import { cn } from "@/lib/utils";

// Menu depends on the role
const linksFor = (role) => [
  { to: "/app", label: "Dashboard", end: true },
  { to: "/app/projects", label: "Projects" },
  { to: "/app/tasks", label: role === "employee" ? "My tasks" : "Tasks", end: true },
  ...(role !== "employee" ? [{ to: "/app/tasks/new", label: "Add task" }] : []),
  { to: "/app/teams", label: "Teams" },
  { to: "/app/team", label: "Directory" },
  { to: "/app/documents", label: "Documents" },
  ...(role === "admin" ? [{ to: "/app/accounts", label: "Accounts" }, { to: "/app/logs", label: "Logs" }] : []),
];

export default function AppLayout() {
  const [status, setStatus] = useSystemStatus();
  const { notice } = useData();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = linksFor(user?.role);
  const signOut = async () => { await logout(); navigate("/login", { replace: true }); };

  return (
    <div className="flex min-h-screen flex-col">
      <SystemBanner appName="PulseWorks" environment={import.meta.env.MODE} status={status} />
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo to="/app" />
          <nav className="flex flex-wrap items-center gap-1">
            {links.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => cn("rounded-full px-3.5 py-1.5 text-sm font-semibold", isActive ? "bg-brand-tint text-brand-deep" : "text-ink/70 hover:bg-ink/5")}>
                {n.label}
              </NavLink>
            ))}
            <NotificationBell />
            <Link to="/app/profile" className="ml-2 flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-ink/5" aria-label="My profile">
              <Avatar name={user?.fullName} src={user?.avatarUrl} size={28} />
              <span className="hidden max-w-[8rem] truncate font-medium sm:inline">{user?.fullName}</span>
            </Link>
            <button onClick={signOut} className="flex items-center gap-1 rounded-md px-3 py-1.5 text-sm text-ink/60 hover:bg-ink/5">
              <LogOut size={15} /> Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        <Outlet context={{ status, setStatus }} />
      </main>
      <footer className="border-t border-line bg-white px-4 py-4">
        <div className="mx-auto max-w-7xl"><SystemBanner variant="footer" appName="PulseWorks" environment={import.meta.env.MODE} status={status} /></div>
      </footer>
      <AiAssistant />
      {notice && <div role="status" className="fixed bottom-5 left-5 z-40 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-paper shadow-lg">{notice}</div>}
    </div>
  );
}
