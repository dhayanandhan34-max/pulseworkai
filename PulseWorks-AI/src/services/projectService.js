import { db } from "./http";

export const fetchProjects = (params) => db.get("/projects", { params }).then((r) => r.data);
export const fetchProject = (id) => db.get(`/projects/${id}`).then((r) => r.data);
export const createProject = (p) => db.post("/projects", p).then((r) => r.data);
export const updateProject = (id, patch) => db.put(`/projects/${id}`, patch).then((r) => r.data);
export const deleteProject = (id) => db.delete(`/projects/${id}`).then((r) => r.data);
