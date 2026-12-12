import Project from "../models/Project.js";
import Team from "../models/Team.js";

// Which projects can this user see?  admin: all. manager: the ones they manage/created. employee: projects of their teams.
export async function visibleProjectFilter(user) {
  if (user.role === "admin") return {};
  if (user.role === "manager") return { $or: [{ manager: user.id }, { createdBy: user.id }] };
  const teams = await Team.find({ $or: [{ members: user.id }, { leader: user.id }] }, "_id");
  return { teams: { $in: teams.map((t) => t._id) } };
}

// Which tasks can this user see?  admin: all. manager: tasks in their projects, made by them, or given to them. employee: only theirs.
export async function visibleTaskFilter(user) {
  if (user.role === "admin") return {};
  if (user.role === "employee") return { assigneeId: user.id };
  const mine = await Project.find({ $or: [{ manager: user.id }, { createdBy: user.id }] }, "_id");
  return { $or: [{ createdBy: user.id }, { assigneeId: user.id }, { project: { $in: mine.map((p) => p._id) } }] };
}

// Can this user fully manage (edit every field of) this task?
export async function canManageTask(user, task) {
  if (user.role === "admin") return true;
  if (user.role !== "manager") return false;
  if (String(task.createdBy) === user.id) return true;
  if (!task.project) return false;
  const p = await Project.findById(task.project, "manager createdBy");
  return !!p && (String(p.manager) === user.id || String(p.createdBy) === user.id);
}

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const getTenantId = (user) => String(user?.tenantId || user?.id || "");
export function pageParams(query, def = 10) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || def));
  return { page, limit, skip: (page - 1) * limit };
}
