import { buildBody, db } from "./http";

export const fetchTasks = () => db.get("/tasks").then((r) => r.data);
export const fetchTask = (id) => db.get(`/tasks/${id}`).then((r) => r.data);
export const createTask = (task, file) => db.post("/tasks", buildBody(task, file, false)).then((r) => r.data);
export const updateTask = (id, patch, file, removeImage) => db.put(`/tasks/${id}`, buildBody(patch, file, removeImage)).then((r) => r.data);
export const deleteTask = (id) => db.delete(`/tasks/${id}`).then((r) => r.data);
export const addComment = (id, text) => db.post(`/tasks/${id}/comments`, { text }).then((r) => r.data);
