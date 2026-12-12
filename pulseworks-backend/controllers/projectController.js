import Project from "../models/Project.js";
import Team from "../models/Team.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { escapeRegex, pageParams, visibleProjectFilter } from "../utils/access.js";
import { logActivity, teamAudience } from "../utils/activity.js";
import { logAudit } from "../config/logger.js";
import { PROJECT_STATUSES, projectSchema } from "../validators/schemas.js";

const POP = [{ path: "manager", select: "fullName email avatarUrl" }, { path: "teams", select: "name leader members" }];
const str = (v) => String(v?._id ?? v ?? "");

// Progress = completed tasks / all tasks of the project
async function withProgress(projects) {
  const ids = projects.map((p) => p._id);
  const rows = await Task.aggregate([{ $match: { project: { $in: ids } } }, { $group: { _id: "$project", total: { $sum: 1 }, done: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } } } }]);
  const map = new Map(rows.map((r) => [String(r._id), r]));
  return projects.map((p) => {
    const r = map.get(p.id) || { total: 0, done: 0 };
    return { ...p.toJSON(), taskCount: r.total, doneCount: r.done, progress: r.total ? Math.round((r.done / r.total) * 100) : 0 };
  });
}
const load = async (id) => { const p = await Project.findById(id).populate(POP); if (!p) throw new HttpError(404, "Project not found."); return p; };
const canManage = (user, p) => user.role === "admin" || (user.role === "manager" && (str(p.manager) === user.id || str(p.createdBy) === user.id));

async function checkRefs(data) {
  if (data.manager) {
    const m = await User.findById(data.manager, "role isActive");
    if (!m || !m.isActive || !["manager", "admin"].includes(m.role)) throw new HttpError(400, "The project manager must be an active manager or admin.");
  }
  if (data.teams?.length && (await Team.countDocuments({ _id: { $in: data.teams } })) !== new Set(data.teams).size) throw new HttpError(400, "One of the teams does not exist.");
}
const audience = async (p) => [str(p.manager), ...(await teamAudience(p.teams.map(str)))].filter(Boolean);

// GET /api/projects?q=&status=&page=&limit=   -> array, or { items,total,page,pages } when page is given
export const getProjects = asyncHandler(async (req, res) => {
  const filter = await visibleProjectFilter(req.user);
  const and = [filter];
  if (req.query.q) and.push({ name: new RegExp(escapeRegex(String(req.query.q).slice(0, 80)), "i") });
  if (PROJECT_STATUSES.includes(req.query.status)) and.push({ status: req.query.status });
  const query = { $and: and };
  if (!req.query.page) return res.json(await withProgress(await Project.find(query).sort({ createdAt: -1 }).populate(POP)));
  const { page, limit, skip } = pageParams(req.query);
  const [rows, total] = await Promise.all([Project.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(POP), Project.countDocuments(query)]);
  res.json({ items: await withProgress(rows), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/projects/:id
export const getProject = asyncHandler(async (req, res) => {
  const p = await load(req.params.id);
  const visible = await Project.exists({ $and: [{ _id: p._id }, await visibleProjectFilter(req.user)] });
  if (!visible) throw new HttpError(403, "You don't have access to this project.");
  res.json((await withProgress([p]))[0]);
});

// POST /api/projects   (admin, manager)
export const createProject = asyncHandler(async (req, res) => {
  const data = projectSchema.parse(req.body);
  if (req.user.role === "manager") data.manager = req.user.id; // managers manage their own projects
  await checkRefs(data);
  const project = await Project.create({ ...data, createdBy: req.user.id });
  const full = await load(project.id);
  await logActivity({ type: "project.created", message: `${req.user.fullName} created the project "${project.name}"`, actor: req.user, recipients: await audience(full), entity: "project", entityId: project.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "project", action: "project.created", message: `${req.user.fullName} created project "${project.name}"`, target: project.name, ip: req.ip });
  res.status(201).json((await withProgress([full]))[0]);
});

// PUT /api/projects/:id   (admin, or the manager of that project)
export const updateProject = asyncHandler(async (req, res) => {
  const project = await load(req.params.id);
  if (!canManage(req.user, project)) throw new HttpError(403, "Only an admin or the project's manager can change this project.");
  const data = projectSchema.innerType().partial().parse(req.body);
  if (req.user.role === "manager") delete data.manager; // only admins can hand a project to another manager
  await checkRefs(data);
  const before = await audience(project);
  const oldStatus = project.status;
  project.set(data);
  if (project.endDate < project.startDate) throw new HttpError(400, "The end date must be after the start date.");
  await project.save();
  const full = await load(project.id);
  const changed = oldStatus !== project.status;
  await logActivity({
    type: changed ? "project.status_changed" : "project.updated",
    message: changed ? `${req.user.fullName} changed the status of "${project.name}" from ${oldStatus} to ${project.status}` : `${req.user.fullName} updated the project "${project.name}"`,
    actor: req.user, recipients: [...before, ...(await audience(full))], entity: "project", entityId: project.id,
  });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "project", action: changed ? "project.status_changed" : "project.updated", message: changed ? `${req.user.fullName} changed project "${project.name}" status from ${oldStatus} to ${project.status}` : `${req.user.fullName} updated project "${project.name}"`, target: project.name, ip: req.ip });
  res.json((await withProgress([full]))[0]);
});

// DELETE /api/projects/:id   (admin)
export const deleteProject = asyncHandler(async (req, res) => {
  const project = await load(req.params.id);
  const to = await audience(project);
  await Task.updateMany({ project: project._id }, { $set: { project: null } });
  await project.deleteOne();
  await logActivity({ type: "project.updated", message: `${req.user.fullName} deleted the project "${project.name}"`, actor: req.user, recipients: to, entity: "project", entityId: project.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "project", action: "project.deleted", message: `${req.user.fullName} deleted project "${project.name}"`, target: project.name, ip: req.ip });
  res.json({ message: "Project deleted." });
});
