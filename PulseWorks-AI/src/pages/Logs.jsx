import { useCallback, useEffect, useState } from "react";
import { FileText, RefreshCw } from "lucide-react";
import Avatar from "@/components/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { fetchLogs } from "@/services/adminService";

const roleBadge = { admin: "bad", manager: "warn", employee: "neutral", unknown: "neutral" };
const categoryLabel = { auth: "Login & Account", task: "Task", project: "Project", team: "Team", user: "User / Directory", ai: "AI" };
const levelBadge = { error: "bad", warn: "warn", info: "good", http: "neutral", debug: "neutral" };

// Admin only: shows employee/user audit logs (logins, logouts, tasks, projects, teams, AI) plus server logs.
export default function Logs() {
  const [file, setFile] = useState("audit");
  const [role, setRole] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [q, setQ] = useState("");
  const [data, setData] = useState({ file: "audit.log", total: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAudit = file === "audit";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLogs({
        file,
        role: isAudit ? (role || undefined) : undefined,
        category: isAudit ? (category || undefined) : undefined,
        level: !isAudit ? (level || undefined) : undefined,
        q: q.trim() || undefined,
        limit: 150,
      });
      setData(res);
      setError("");
    } catch (e) {
      setError(e.friendlyMessage || "Could not load server logs.");
    } finally {
      setLoading(false);
    }
  }, [file, isAudit, role, category, level, q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-brand-deep">
            <FileText size={26} className="text-brand" /> Employee & System Logs
          </h1>
          <p className="mt-1 text-ink/70">
            {isAudit
              ? `Tracks employee, manager, and admin actions (login, logout, tasks, comments, teams, projects) from ${data.file}.`
              : `Winston technical logs from pulseworks-backend/logs/${data.file}.`}{" "}
            ({data.total} entries)
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select aria-label="Log view" value={file} onChange={(e) => setFile(e.target.value)}>
          <option value="audit">Employee & User Activity (audit.log)</option>
          <option value="combined">All Server & HTTP Logs (combined.log)</option>
          <option value="error">Server Errors Only (error.log)</option>
        </Select>

        {isAudit ? (
          <>
            <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="">All roles</option>
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </Select>
            <Select aria-label="Filter by action category" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All actions</option>
              <option value="auth">Login, Logout & Profile</option>
              <option value="task">Tasks & Comments</option>
              <option value="project">Projects</option>
              <option value="team">Teams</option>
              <option value="user">User Accounts & Directory</option>
              <option value="ai">AI Usage</option>
            </Select>
          </>
        ) : (
          <Select aria-label="Filter by level" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All levels</option>
            <option value="error">error</option>
            <option value="warn">warn</option>
            <option value="info">info</option>
            <option value="http">http</option>
          </Select>
        )}

        <Input
          placeholder={isAudit ? "Search employee, email, task..." : "Search URL, message, status..."}
          aria-label="Search logs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {error && <p role="alert" className="text-sm text-danger">{error}</p>}

      {loading && data.items.length === 0 ? (
        <p className="text-ink/60">Loading logs…</p>
      ) : data.items.length === 0 ? (
        <Card className="border-dashed p-8 text-center text-ink/65">
          {isAudit
            ? "No employee activity logged yet. Log in/out or create/update a task as an employee or admin and click Refresh."
            : "No log entries match these filters yet."}
        </Card>
      ) : isAudit ? (
        <Card className="divide-y divide-line overflow-hidden">
          {data.items.map((entry, idx) => (
            <div key={`${entry.timestamp || ""}-${idx}`} className="flex flex-wrap items-start gap-3 px-4 py-3.5 text-sm">
              <Avatar name={entry.actorName || "User"} size={34} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-ink">{entry.actorName || "Unknown"}</span>
                  {entry.actorEmail && <span className="text-xs text-ink/55">({entry.actorEmail})</span>}
                  <Badge variant={roleBadge[entry.actorRole] || "neutral"}>{entry.actorRole || "user"}</Badge>
                  <Badge variant={entry.level === "warn" ? "warn" : "good"}>
                    {categoryLabel[entry.category] || entry.category || "Activity"}
                  </Badge>
                </div>
                <p className="mt-1 text-ink/85">{entry.message}</p>
                <p className="mt-0.5 font-mono text-xs text-ink/50">
                  {entry.timestamp}
                  {entry.action ? ` · ${entry.action}` : ""}
                  {entry.ip ? ` · IP ${entry.ip}` : ""}
                </p>
              </div>
            </div>
          ))}
        </Card>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {data.items.map((entry, idx) => {
            const { timestamp, level: lvl, message, service: _s, isAudit: _a, ...meta } = entry;
            const hasMeta = Object.keys(meta).length > 0;
            return (
              <div key={`${timestamp || ""}-${idx}`} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={levelBadge[lvl] || "neutral"}>{lvl || "info"}</Badge>
                  <span className="font-mono text-xs text-ink/55">{timestamp}</span>
                  <span className="font-medium text-ink">{message}</span>
                </div>
                {hasMeta && (
                  <pre className="mt-1.5 overflow-x-auto rounded bg-paper px-2.5 py-1.5 font-mono text-xs text-ink/70">
                    {JSON.stringify(meta)}
                  </pre>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
