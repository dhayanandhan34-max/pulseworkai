import User from "../models/User.js";
import Task from "../models/Task.js";
import Team from "../models/Team.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { deleteImage } from "../utils/cloudinaryHelpers.js";
import { escapeRegex, pageParams } from "../utils/access.js";
import { adminIds, logActivity } from "../utils/activity.js";
import { logAudit } from "../config/logger.js";
import { disconnectUser } from "../socket.js";
import { ROLES, statusSchema, userCreateSchema, userUpdateSchema } from "../validators/schemas.js";

const findUser = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "User not found.");
  return user;
};
const tell = async (actor, user, type, message) =>
  logActivity({ type, message, actor, recipients: await adminIds(), entity: "user", entityId: user.id });

// GET /api/users?q=&role=&isActive=&page=&limit=   (admin) -> { items, total, page, pages }
export const getUsers = asyncHandler(async (req, res) => {
  const { q, role, isActive } = req.query;
  const filter = {};
  if (q) { const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), "i"); filter.$or = [{ fullName: rx }, { email: rx }]; }
  if (role && ROLES.includes(role)) filter.role = role;
  if (isActive === "true" || isActive === "false") filter.isActive = isActive === "true";
  const { page, limit, skip } = pageParams(req.query);
  const [items, total] = await Promise.all([User.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit), User.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

// GET /api/users/directory  (any logged-in user): just enough to pick a person for a task or team
export const getDirectory = asyncHandler(async (_req, res) => {
  const users = await User.find({ isActive: true }, "fullName email role avatarUrl").sort({ fullName: 1 });
  res.json(users);
});

export const getUser = asyncHandler(async (req, res) => res.json(await findUser(req.params.id)));

export const createUser = asyncHandler(async (req, res) => {
  const data = userCreateSchema.parse(req.body);
  if (await User.exists({ email: data.email })) throw new HttpError(409, "An account with this email already exists.");
  const user = await User.create(data);
  await tell(req.user, user, "user.created", `${req.user.fullName} created the ${user.role} account of ${user.fullName}`);
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: "user.created", message: `${req.user.fullName} created ${user.role} account for ${user.fullName} (${user.email})`, target: user.email, ip: req.ip });
  res.status(201).json(user);
});

export const updateUser = asyncHandler(async (req, res) => {
  const data = userUpdateSchema.parse(req.body);
  const user = await findUser(req.params.id);
  if (req.params.id === req.user.id && ((data.role && data.role !== user.role) || data.isActive === false)) throw new HttpError(400, "You can't change your own role or deactivate yourself.");
  if (data.email && data.email !== user.email && (await User.exists({ email: data.email }))) throw new HttpError(409, "An account with this email already exists.");
  const wasActive = user.isActive;
  user.set(data);
  await user.save();
  if (!user.isActive) disconnectUser(user.id);
  const type = wasActive !== user.isActive ? (user.isActive ? "user.activated" : "user.deactivated") : "user.updated";
  await tell(req.user, user, type, `${req.user.fullName} ${type === "user.updated" ? "updated" : user.isActive ? "activated" : "deactivated"} the account of ${user.fullName}`);
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: type, message: `${req.user.fullName} ${type === "user.updated" ? "updated" : user.isActive ? "activated" : "deactivated"} account of ${user.fullName}`, target: user.email, ip: req.ip });
  res.json(user);
});

// PUT /api/users/:id/status   { isActive }   activate or deactivate an account
export const setUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = statusSchema.parse(req.body);
  const user = await findUser(req.params.id);
  if (req.params.id === req.user.id) throw new HttpError(400, "You can't deactivate your own account.");
  if (user.isActive === isActive) return res.json(user);
  user.isActive = isActive;
  await user.save();
  if (!isActive) disconnectUser(user.id);
  await tell(req.user, user, isActive ? "user.activated" : "user.deactivated", `${req.user.fullName} ${isActive ? "activated" : "deactivated"} the account of ${user.fullName}`);
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: isActive ? "user.activated" : "user.deactivated", message: `${req.user.fullName} ${isActive ? "activated" : "deactivated"} account of ${user.fullName}`, target: user.email, ip: req.ip });
  res.json(user);
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "You can't delete your own account here.");
  const user = await findUser(req.params.id);
  if (await Task.exists({ assigneeId: user.id })) throw new HttpError(409, "This user still has tasks. Give those tasks to someone else, or deactivate the account instead.");
  await deleteImage(user.avatarId);
  await Team.updateMany({}, { $pull: { members: user._id } });
  await Team.updateMany({ leader: user._id }, { $set: { leader: null } });
  await user.deleteOne();
  disconnectUser(user.id);
  await tell(req.user, user, "user.deleted", `${req.user.fullName} deleted the account of ${user.fullName}`);
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: "user.deleted", message: `${req.user.fullName} deleted account of ${user.fullName}`, target: user.email, ip: req.ip });
  res.json({ message: "User deleted." });
});
