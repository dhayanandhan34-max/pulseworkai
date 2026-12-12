import Task from "../models/Task.js";
import User from "../models/User.js";
import Project from "../models/Project.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { PICTURE_LOOK, deleteImage, uploadImage } from "../utils/cloudinaryHelpers.js";
import { canManageTask, escapeRegex, pageParams, visibleTaskFilter } from "../utils/access.js";
import { logActivity, teamAudience } from "../utils/activity.js";
import { logAudit } from "../config/logger.js";
import { PRIORITIES, STATUSES, commentSchema, taskSchema } from "../validators/schemas.js";
import Team from "../models/Team.js";
import mongoose from "mongoose";

const str = (v) => String(v?._id ?? v ?? "");
const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// Finds a task, but only if this user is allowed to see it
const findVisible = async (user, id) => {
  const task = await Task.findById(id);
  if (!task) throw new HttpError(404, "Task not found.");
  const ok = await Task.exists({ $and: [{ _id: task._id }, await visibleTaskFilter(user)] });
  if (!ok) throw new HttpError(403, "You don't have access to this task.");
  return task;
};

// The assignee must be an active user. If the task is in a project with teams, the assignee must belong to one of them.
async function checkAssignee(id, projectId) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "That person does not exist.");
  const u = await User.findById(id, "isActive");
  if (!u || !u.isActive) throw new HttpError(400, "That person does not exist or is deactivated.");
  if (projectId) {
    const p = await Project.findById(projectId, "teams");
    if (p?.teams.length) {
      const ok = await Team.exists({ _id: { $in: p.teams }, $or: [{ members: id }, { leader: id }] });
      if (!ok) throw new HttpError(400, "Choose someone from the teams of this project.");
    }
  }
}
async function checkProject(user, projectId) {
  if (!projectId) return;
  if (!mongoose.isValidObjectId(projectId)) throw new HttpError(400, "That project does not exist.");
  const p = await Project.findById(projectId, "manager createdBy");
  if (!p) throw new HttpError(400, "That project does not exist.");
  if (user.role === "manager" && str(p.manager) !== user.id && str(p.createdBy) !== user.id) throw new HttpError(403, "You can only add tasks to projects you manage.");
}
// People who should hear about a change: the assignee, the creator, the project manager and the relevant team members/leaders
async function interested(task) {
  const ids = [str(task.assigneeId), str(task.createdBy)];
  if (task.project) {
    const p = await Project.findById(task.project, "manager teams");
    if (p) {
      ids.push(str(p.manager));
      const teamIds = (p.teams || []).map(str).filter(Boolean);
      if (teamIds.length) ids.push(...(await teamAudience(teamIds)));
    }
  }
  return ids.filter(Boolean);
}
const split = (body) => { const { removeImage, ...fields } = body; return { fields, removeImage: removeImage === "true" || removeImage === true }; };

// GET /api/tasks?q=&status=&priority=&project=&assignee=&overdue=true&page=&limit=
// Each role only gets its own tasks. Returns an array, or { items,total,page,pages } when "page" is given.
export const getTasks = asyncHandler(async (req, res) => {
  const { q, status, priority, project, assignee, overdue } = req.query;
  const and = [await visibleTaskFilter(req.user)];
  if (STATUSES.includes(status)) and.push({ status });
  if (PRIORITIES.includes(priority)) and.push({ priority });
  if (project && mongoose.isValidObjectId(project)) and.push({ project });
  if (assignee && mongoose.isValidObjectId(assignee)) and.push({ assigneeId: assignee });
  if (overdue === "true") and.push({ status: { $ne: "Completed" }, dueDate: { $lt: todayISO() } });
  if (q) { const rx = new RegExp(escapeRegex(String(q).slice(0, 80)), "i"); and.push({ $or: [{ title: rx }, { description: rx }] }); }
  const query = { $and: and };
  if (!req.query.page) return res.json(await Task.find(query).sort({ createdAt: -1 }).limit(1000));
  const { page, limit, skip } = pageParams(req.query);
  const [items, total] = await Promise.all([Task.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit), Task.countDocuments(query)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/tasks/:id
export const getTask = asyncHandler(async (req, res) => res.json(await findVisible(req.user, req.params.id)));

// POST /api/tasks   (admin, manager)  JSON, or form-data with an optional "image"
export const createTask = asyncHandler(async (req, res) => {
  const data = taskSchema.parse(split(req.body).fields);
  await checkProject(req.user, data.projectId);
  await checkAssignee(data.assigneeId, data.projectId);
  const { projectId, ...rest } = data;
  const task = new Task({ ...rest, project: projectId, createdBy: req.user.id });
  if (req.file) {
    const img = await uploadImage(req.file.buffer, "tasks", PICTURE_LOOK);
    task.attachmentUrl = img.url; task.attachmentId = img.publicId;
  }
  try { await task.save(); }
  catch (e) { await deleteImage(task.attachmentId); throw e; }
  await logActivity({ type: "task.created", message: `${req.user.fullName} assigned you the task "${task.title}"`, actor: req.user, recipients: [str(task.assigneeId)], entity: "task", entityId: task.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "task", action: "task.created", message: `${req.user.fullName} created task "${task.title}"`, target: task.title, ip: req.ip });
  res.status(201).json(task);
});

// PUT /api/tasks/:id
//   admin / the manager of the task: every field
//   employee: only the status of a task assigned to them
export const updateTask = asyncHandler(async (req, res) => {
  const task = await findVisible(req.user, req.params.id);
  const manage = await canManageTask(req.user, task);
  const isAssignee = str(task.assigneeId) === req.user.id;
  if (!manage && !isAssignee) throw new HttpError(403, "You can't change this task.");

  const { fields, removeImage } = split(req.body);
  if (!manage) {
    const keys = Object.keys(fields);
    if (keys.length === 0 || keys.some((k) => k !== "status") || req.file || removeImage) throw new HttpError(403, "You can only change the status of your own tasks.");
  }
  const patch = taskSchema.partial().parse(fields); // unknown fields (like createdBy) are rejected
  if (patch.projectId !== undefined) await checkProject(req.user, patch.projectId);
  const nextProject = patch.projectId !== undefined ? patch.projectId : task.project;
  if (patch.assigneeId || patch.projectId !== undefined) await checkAssignee(patch.assigneeId || str(task.assigneeId), nextProject);

  // remember what changes, so the right people are told
  const before = { status: task.status, priority: task.priority, dueDate: task.dueDate, assignee: str(task.assigneeId) };
  if ((patch.title !== undefined && patch.title !== task.title) || (patch.description !== undefined && patch.description !== task.description)) {
    task.aiSummary = ""; task.aiSummaryHash = ""; task.aiSummaryAt = null; // the old AI summary is no longer true
  }
  const { projectId, ...rest } = patch;
  task.set(rest);
  if (projectId !== undefined) task.project = projectId;
  let oldId = "";
  if (req.file) {
    const img = await uploadImage(req.file.buffer, "tasks", PICTURE_LOOK);
    oldId = task.attachmentId;
    task.attachmentUrl = img.url; task.attachmentId = img.publicId;
  } else if (removeImage) {
    oldId = task.attachmentId;
    task.attachmentUrl = ""; task.attachmentId = "";
  }
  await task.save();
  await deleteImage(oldId);

  const who = req.user.fullName;
  const changes = [];
  if (task.status !== before.status) changes.push(`status to ${task.status}`);
  if (task.priority !== before.priority) changes.push(`priority to ${task.priority}`);
  if (task.dueDate !== before.dueDate) changes.push(`due date to ${task.dueDate}`);
  if (str(task.assigneeId) !== before.assignee) {
    await logActivity({ type: "task.assigned", message: `${who} assigned you the task "${task.title}"`, actor: req.user, recipients: [str(task.assigneeId)], entity: "task", entityId: task.id });
  }
  if (changes.length) {
    const type = task.status !== before.status ? "task.status_changed" : task.priority !== before.priority ? "task.priority_changed" : "task.due_changed";
    const to = (await interested(task)).filter((id) => id !== str(task.assigneeId) || str(task.assigneeId) === before.assignee);
    await logActivity({ type, message: `${who} changed ${changes.join(", ")} of "${task.title}"`, actor: req.user, recipients: to, entity: "task", entityId: task.id });
  }
  logAudit({ actor: who, email: req.user.email, role: req.user.role, category: "task", action: "task.updated", message: `${who} updated task "${task.title}"${changes.length ? ` (${changes.join(", ")})` : ""}`, target: task.title, ip: req.ip });
  res.json(task);
});

// POST /api/tasks/:id/comments   { text }
export const addComment = asyncHandler(async (req, res) => {
  const { text } = commentSchema.parse(req.body);
  const task = await findVisible(req.user, req.params.id);
  task.comments.push({ user: req.user.id, userName: req.user.fullName, text });
  await task.save();
  await logActivity({ type: "task.comment", message: `${req.user.fullName} commented on "${task.title}"`, actor: req.user, recipients: await interested(task), entity: "task", entityId: task.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "task", action: "task.comment", message: `${req.user.fullName} commented on task "${task.title}"`, target: task.title, ip: req.ip });
  res.status(201).json(task);
});

// DELETE /api/tasks/:id   (admin only)
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new HttpError(404, "Task not found.");
  await deleteImage(task.attachmentId);
  await task.deleteOne();
  await logActivity({ type: "task.deleted", message: `${req.user.fullName} deleted the task "${task.title}"`, actor: req.user, recipients: await interested(task), entity: "task", entityId: task.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "task", action: "task.deleted", message: `${req.user.fullName} deleted task "${task.title}"`, target: task.title, ip: req.ip });
  res.json({ message: "Task deleted." });
});
