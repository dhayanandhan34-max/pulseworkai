import { db } from "./http";

export const fetchTeams = () => db.get("/teams").then((r) => r.data);
export const fetchTeam = (id) => db.get(`/teams/${id}`).then((r) => r.data);
export const createTeam = (team) => db.post("/teams", team).then((r) => r.data);
export const updateTeam = (id, patch) => db.put(`/teams/${id}`, patch).then((r) => r.data);
export const deleteTeam = (id) => db.delete(`/teams/${id}`).then((r) => r.data);
export const addMember = (id, userId) => db.post(`/teams/${id}/members`, { userId }).then((r) => r.data);
export const removeMember = (id, userId) => db.delete(`/teams/${id}/members/${userId}`).then((r) => r.data);
