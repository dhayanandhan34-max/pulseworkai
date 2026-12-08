import { buildBody, db } from "./http";

export const fetchEmployees = () => db.get("/employees").then((r) => r.data);
export const createEmployee = (emp, file) => db.post("/employees", buildBody(emp, file, false)).then((r) => r.data);
export const updateEmployee = (id, patch, file, removeImage) => db.put(`/employees/${id}`, buildBody(patch, file, removeImage)).then((r) => r.data);
export const deleteEmployee = (id) => db.delete(`/employees/${id}`).then((r) => r.data);
export const bulkCreateEmployees = (list) => db.post("/employees/bulk", list).then((r) => r.data);
export const resetSampleData = () => db.post("/reset").then((r) => r.data);
