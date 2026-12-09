import { Server } from "socket.io";
import cookie from "cookie";
import Team from "./models/Team.js";
import { COOKIE_NAME, userFromToken } from "./middleware/auth.js";
import logger from "./config/logger.js";

let io = null;

// Socket.IO uses the same HttpOnly login cookie as the REST API, so there is no second login.
export function initSocket(httpServer, origins) {
  io = new Server(httpServer, { cors: { origin: origins, credentials: true, methods: ["GET", "POST"] } });

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || "";
      const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
      const token = cookie.parse(socket.handshake.headers.cookie || "")[COOKIE_NAME] || socket.handshake.auth?.token || bearer;
      if (!token) return next(new Error("Not logged in"));
      socket.user = await userFromToken(token);
      next();
    } catch (e) { next(new Error(e.message || "Not allowed")); }
  });

  io.on("connection", async (socket) => {
    const u = socket.user;
    socket.join(`user:${u.id}`);
    socket.join(`role:${u.role}`);
    const teams = await Team.find({ $or: [{ members: u.id }, { leader: u.id }] }, "_id");
    teams.forEach((t) => socket.join(`team:${t.id}`));
    logger.info("Socket connected", { userId: u.id, role: u.role });
    socket.on("disconnect", (reason) => logger.info("Socket disconnected", { userId: u.id, reason }));
  });
  return io;
}

// One emit to many rooms: Socket.IO sends it once per socket, so nobody gets a duplicate.
export const emitToUsers = (ids, event, payload) => { if (io && ids.length) io.to(ids.map((id) => `user:${id}`)).emit(event, payload); };
// Live activity feed broadcast to specific rooms (e.g. actor and admins) without triggering bell notifications.
export const emitToRooms = (rooms, event, payload) => { if (io && rooms.length) io.to(rooms).emit(event, payload); };
// Logout: close every open socket of this user
export const disconnectUser = (id) => { if (io) io.in(`user:${id}`).disconnectSockets(true); };
// Keep rooms right when someone is added to / removed from a team while online
export const joinTeamRoom = (userId, teamId) => { if (io) io.in(`user:${userId}`).socketsJoin(`team:${teamId}`); };
export const leaveTeamRoom = (userId, teamId) => { if (io) io.in(`user:${userId}`).socketsLeave(`team:${teamId}`); };
export const deleteTeamRoom = (teamId) => { if (io) io.in(`team:${teamId}`).socketsLeave(`team:${teamId}`); };
