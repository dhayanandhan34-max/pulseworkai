import { db } from "./http";

export const fetchLogs = (params) => db.get("/logs", { params }).then((r) => r.data);
