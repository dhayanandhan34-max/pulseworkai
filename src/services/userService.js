import { db } from "./http";

// Admin only
export const fetchUsers = () => db.get("/users").then((r) => r.data);
export const createUser = (user) => db.post("/users", user).then((r) => r.data);
export const updateUser = (id, patch) => db.put(`/users/${id}`, patch).then((r) => r.data);
export const deleteUser = (id) => db.delete(`/users/${id}`).then((r) => r.data);
