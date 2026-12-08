import Task from "../models/Task.js";
import User from "../models/User.js";
import Team from "../models/Team.js";
import Project from "../models/Project.js";
import asyncHandler from "../utils/asyncHandler.js";
import { visibleProjectFilter, visibleTaskFilter } from "../utils/access.js";
import { STATUSES } from "../validators/schemas.js";

const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// GET /api/dashboard  - numbers depend on the role of the person asking
export const getDashboard = asyncHandler(async (req, res) => {
  const u = req.user, today = todayISO();
  const [taskFilter, projectFilter] = await Promise.all([visibleTaskFilter(u), visibleProjectFilter(u)]);
  const [tasks, projects] = await Promise.all([
    Task.find(taskFilter, "status dueDate assigneeId project"),
    Project.find(projectFilter, "name status teams"),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  tasks.forEach((t) => { byStatus[t.status] += 1; });
  const open = tasks.filter((t) => t.status !== "Completed");

  // project progress from the tasks of each project
  const prog = await Task.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    { $group: { _id: "$project", total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } } } },
  ]);
  const pm = new Map(prog.map((r) => [String(r._id), r]));
  const projectProgress = projects.map((p) => {
    const r = pm.get(p.id) || { total: 0, done: 0 };
    return { id: p.id, name: p.name, status: p.status, total: r.total, done: r.done, progress: r.total ? Math.round((r.done / r.total) * 100) : 0 };
  });

  const out = {
    role: u.role,
    tasks: { total: tasks.length, byStatus, assignedToMe: tasks.filter((t) => String(t.assigneeId) === u.id && t.status !== "Completed").length, overdue: open.filter((t) => t.dueDate < today).length },
    projects: { total: projects.length, active: projects.filter((p) => p.status === "Active").length, completed: projects.filter((p) => p.status === "Completed").length },
    projectProgress,
  };
  if (u.role === "admin") {
    const [totalUsers, activeUsers, totalTeams] = await Promise.all([User.countDocuments(), User.countDocuments({ isActive: true }), Team.countDocuments()]);
    out.users = { total: totalUsers, active: activeUsers };
    out.teams = { total: totalTeams };
  } else {
    out.teams = { total: await Team.countDocuments(u.role === "employee" ? { $or: [{ members: u._id }, { leader: u._id }] } : { _id: { $in: projects.flatMap((p) => p.teams) } }) };
  }
  res.json(out);
});
