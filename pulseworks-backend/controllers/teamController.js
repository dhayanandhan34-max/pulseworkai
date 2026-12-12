import Team from "../models/Team.js";
import Project from "../models/Project.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { logActivity } from "../utils/activity.js";
import { logAudit } from "../config/logger.js";
import { deleteTeamRoom, joinTeamRoom, leaveTeamRoom } from "../socket.js";
import { memberSchema, teamSchema } from "../validators/schemas.js";

const POP = [{ path: "leader", select: "fullName email avatarUrl role" }, { path: "members", select: "fullName email avatarUrl role isActive" }];
const str = (v) => String(v?._id ?? v ?? "");
const load = async (id) => { const t = await Team.findById(id).populate(POP); if (!t) throw new HttpError(404, "Team not found."); return t; };
const audience = (t) => [str(t.leader), ...t.members.map(str)].filter(Boolean);
const mustBeUser = async (id, label = "That user") => {
  const u = await User.findById(id, "isActive");
  if (!u || !u.isActive) throw new HttpError(400, `${label} does not exist or is deactivated.`);
};
// Employees only see teams they belong to. Admins and managers see all teams.
const canSee = (user, team) => user.role !== "employee" || audience(team).includes(user.id);

// GET /api/teams
export const getTeams = asyncHandler(async (req, res) => {
  const filter = req.user.role === "employee" ? { $or: [{ members: req.user.id }, { leader: req.user.id }] } : {};
  res.json(await Team.find(filter).sort({ name: 1 }).populate(POP));
});

// GET /api/teams/:id
export const getTeam = asyncHandler(async (req, res) => {
  const team = await load(req.params.id);
  if (!canSee(req.user, team)) throw new HttpError(403, "You are not a member of this team.");
  const projects = await Project.find({ teams: team._id }, "name status");
  res.json({ ...team.toJSON(), projects: projects.map((p) => ({ id: p.id, name: p.name, status: p.status })) });
});

// POST /api/teams   (admin)
export const createTeam = asyncHandler(async (req, res) => {
  const data = teamSchema.parse(req.body);
  if (await Team.exists({ name: data.name })) throw new HttpError(409, "A team with this name already exists.");
  if (data.leader) await mustBeUser(data.leader, "The leader");
  const team = await Team.create({ ...data, members: data.leader ? [data.leader] : [] });
  if (data.leader) joinTeamRoom(data.leader, team.id);
  const full = await load(team.id);
  await logActivity({ type: "team.updated", message: `${req.user.fullName} created the team "${team.name}"`, actor: req.user, recipients: audience(full), team: team._id, entity: "team", entityId: team.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "team", action: "team.created", message: `${req.user.fullName} created team "${team.name}"`, target: team.name, ip: req.ip });
  res.status(201).json(full);
});

// PUT /api/teams/:id   (admin) name, description, leader
export const updateTeam = asyncHandler(async (req, res) => {
  const data = teamSchema.partial().parse(req.body);
  const team = await load(req.params.id);
  if (data.name && data.name !== team.name && (await Team.exists({ name: data.name }))) throw new HttpError(409, "A team with this name already exists.");
  if (data.leader) await mustBeUser(data.leader, "The leader");
  const before = audience(team);
  if (data.name !== undefined) team.name = data.name;
  if (data.description !== undefined) team.description = data.description;
  if (data.leader !== undefined) {
    team.leader = data.leader;
    if (data.leader && !team.members.some((m) => str(m) === data.leader)) team.members.push(data.leader); // the leader is also a member
  }
  await team.save();
  const full = await load(team.id);
  if (data.leader) joinTeamRoom(data.leader, team.id);
  await logActivity({ type: "team.updated", message: `${req.user.fullName} updated the team "${team.name}"`, actor: req.user, recipients: [...before, ...audience(full)], team: team._id, entity: "team", entityId: team.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "team", action: "team.updated", message: `${req.user.fullName} updated team "${team.name}"`, target: team.name, ip: req.ip });
  res.json(full);
});

// POST /api/teams/:id/members   { userId }   (admin)  - a person can only be in a team once
export const addMember = asyncHandler(async (req, res) => {
  const { userId } = memberSchema.parse(req.body);
  const team = await load(req.params.id);
  await mustBeUser(userId);
  if (team.members.some((m) => str(m) === userId)) throw new HttpError(409, "This person is already in the team.");
  await Team.updateOne({ _id: team._id, members: { $ne: userId } }, { $addToSet: { members: userId } }); // atomic: no duplicates even with two clicks
  joinTeamRoom(userId, team.id);
  const full = await load(team.id);
  const added = full.members.find((m) => str(m) === userId);
  await logActivity({ type: "team.member_added", message: `${req.user.fullName} added ${added?.fullName ?? "someone"} to the team "${team.name}"`, actor: req.user, recipients: audience(full), team: team._id, entity: "team", entityId: team.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "team", action: "team.member_added", message: `${req.user.fullName} added ${added?.fullName ?? "someone"} to team "${team.name}"`, target: team.name, ip: req.ip });
  res.status(201).json(full);
});

// DELETE /api/teams/:id/members/:userId   (admin)
export const removeMember = asyncHandler(async (req, res) => {
  const { userId } = memberSchema.parse({ userId: req.params.userId });
  const team = await load(req.params.id);
  const gone = team.members.find((m) => str(m) === userId);
  if (!gone) throw new HttpError(404, "This person is not in the team.");
  const before = audience(team);
  await Team.updateOne({ _id: team._id }, { $pull: { members: userId }, ...(str(team.leader) === userId ? { $set: { leader: null } } : {}) });
  leaveTeamRoom(userId, team.id);
  const full = await load(team.id);
  await logActivity({ type: "team.member_removed", message: `${req.user.fullName} removed ${gone.fullName} from the team "${team.name}"`, actor: req.user, recipients: before, team: team._id, entity: "team", entityId: team.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "team", action: "team.member_removed", message: `${req.user.fullName} removed ${gone.fullName} from team "${team.name}"`, target: team.name, ip: req.ip });
  res.json(full);
});

// DELETE /api/teams/:id   (admin)
export const deleteTeam = asyncHandler(async (req, res) => {
  const team = await load(req.params.id);
  if (await Project.exists({ teams: team._id })) throw new HttpError(409, "This team is used by a project. Remove it from the project first.");
  const before = audience(team);
  await team.deleteOne();
  deleteTeamRoom(team.id);
  await logActivity({ type: "team.updated", message: `${req.user.fullName} deleted the team "${team.name}"`, actor: req.user, recipients: before, entity: "team", entityId: team.id });
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "team", action: "team.deleted", message: `${req.user.fullName} deleted team "${team.name}"`, target: team.name, ip: req.ip });
  res.json({ message: "Team deleted." });
});
