import HttpError from "../utils/HttpError.js";
import { employeeSchema } from "../validators/schemas.js";

// TASK 8 demo: employees kept in a plain in-memory array (lost when the server restarts).
// The real database version of this API is /api/employees.
let employees = [
  { id: 1, name: "Priya Raman", email: "priya@pulseworks.io", role: "Product Manager", department: "Operations", phone: "9840012345" },
  { id: 2, name: "Arjun Mehta", email: "arjun@pulseworks.io", role: "Frontend Developer", department: "Engineering", phone: "9876543210" },
  { id: 3, name: "Sana Iqbal", email: "sana@pulseworks.io", role: "UI Designer", department: "Design", phone: "" },
];
let nextId = 4;

// Ids must be whole numbers: /api/demo/employees/abc -> 400, /api/demo/employees/99 -> 404
const find = (rawId) => {
  if (!/^\d+$/.test(rawId)) throw new HttpError(400, "Employee id must be a number.");
  const emp = employees.find((e) => e.id === Number(rawId));
  if (!emp) throw new HttpError(404, `No employee with id ${rawId}.`);
  return emp;
};

export const list = (_req, res) => res.json(employees);
export const getOne = (req, res) => res.json(find(req.params.id));

export const create = (req, res) => {
  const data = employeeSchema.parse(req.body);
  if (employees.some((e) => e.email === data.email)) throw new HttpError(409, "An employee with this email already exists.");
  const emp = { id: nextId++, ...data };
  employees.push(emp);
  res.status(201).json(emp);
};

export const update = (req, res) => {
  const emp = find(req.params.id);
  Object.assign(emp, employeeSchema.partial().parse(req.body));
  res.json(emp);
};

export const remove = (req, res) => {
  const emp = find(req.params.id);
  employees = employees.filter((e) => e.id !== emp.id);
  res.json({ message: "Employee deleted." });
};
