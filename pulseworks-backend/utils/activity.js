import Activity from "../models/Activity.js";
import User from "../models/User.js";
import Team from "../models/Team.js";
import { emitToRooms, emitToUsers } from "../socket.js";
import logger from "../config/logger.js";

const str = (v) => String(v?._id ?? v ?? "");

export const adminIds = async () => (await User.find({ role: "admin", isActive: true }, "_id")).map((u) => str(u));

// leaders + members of the given teams
export async function teamAudience(teamIds) {
  if (!teamIds?.length) return [];
  const teams = await Team.find({ _id: { $in: teamIds } }, "leader members");
  return teams.flatMap((t) => [str(t.leader), ...t.members.map(str)]).filter(Boolean);
}

// Saves the event in MongoDB and pushes it live (Socket.IO) to every recipient except the person who did it.
// The same person is never notified twice (the recipient list is de-duplicated). Never throws: a failed
// notification must not break the real action.
export async function logActivity({ type, message, actor, recipients = [], team = null, entity = "", entityId = "" }) {
  try {
    const ids = [...new Set(recipients.map(str).filter(Boolean))].filter((id) => id !== str(actor));
    const doc = await Activity.create({ type, message, performedBy: actor.id, targetUsers: ids, targetTeam: team, entity, entityId: str(entityId) });
    const payload = {
      id: doc.id, type, message, entity, entityId: str(entityId), read: false, createdAt: doc.createdAt,
      performedBy: { id: actor.id, fullName: actor.fullName, avatarUrl: actor.avatarUrl || "" },
    };
    if (ids.length) emitToUsers(ids, "notification", payload);
    emitToRooms([`user:${actor.id}`, "role:admin"], "activity", payload);
    return doc;
  } catch (e) { logger.error("Could not record activity", { error: e.message }); return null; }
}

export const shapeActivity = (a, meId) => ({
  id: a.id, type: a.type, message: a.message, entity: a.entity, entityId: a.entityId, createdAt: a.createdAt,
  read: a.readBy.some((u) => str(u) === meId),
  performedBy: a.performedBy?.fullName ? { id: str(a.performedBy), fullName: a.performedBy.fullName, avatarUrl: a.performedBy.avatarUrl || "" } : { id: str(a.performedBy), fullName: "Someone", avatarUrl: "" },
});
