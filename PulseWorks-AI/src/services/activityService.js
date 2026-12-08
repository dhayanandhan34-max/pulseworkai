import { db } from "./http";

export const fetchDashboard = () => db.get("/dashboard").then((r) => r.data);
export const fetchActivities = (limit = 20) => db.get("/activities", { params: { limit } }).then((r) => r.data);
export const fetchNotifications = () => db.get("/notifications").then((r) => r.data);
export const markRead = (id) => db.put(`/notifications/${id}/read`).then((r) => r.data);
export const markAllRead = () => db.put("/notifications/read-all").then((r) => r.data);
