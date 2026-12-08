import { db } from "./http";

// Admin only
export const fetchUsers = () => db.get("/users", { params: { limit: 100 } }).then((r) => r.data.items);
export const createUser = (user) => db.post("/users", user).then((r) => r.data);
export const updateUser = (id, patch) => db.put(`/users/${id}`, patch).then((r) => r.data);
export const deleteUser = (id) => db.delete(`/users/${id}`).then((r) => r.data);
export const fetchUserPage = (params) => db.get("/users", { params }).then((r) => r.data); // { items, total, page, pages }
export const setUserActive = (id, isActive) => db.put(`/users/${id}/status`, { isActive }).then((r) => r.data);
// Names of active people, for every role (task + team forms)
export const fetchDirectory = () => db.get("/users/directory").then((r) => r.data);
