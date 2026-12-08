import { z } from "zod";

export const STATUSES = ["Pending", "In Progress", "In Review", "Completed"];
export const ROLES = ["admin", "manager", "employee"];
export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const DEPARTMENTS = ["Engineering", "Design", "Operations", "Sales", "HR"];

const email = z.string().trim().toLowerCase().email("That email doesn't look right");

export const passwordRule = z.string()
  .min(8, "Password needs at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password needs at least one letter")
  .regex(/\d/, "Password needs at least one number");

const fullName = z.string().trim().min(3, "Name needs at least 3 characters").max(60, "Name is too long");

export const registerSchema = z.object({ fullName, email, password: passwordRule }).strict();
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") }).strict();
export const profileSchema = z.object({ fullName }).strict();
export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: passwordRule }).strict();

// Used by the admin user APIs
export const userCreateSchema = z.object({ fullName, email, password: passwordRule, role: z.enum(ROLES).default("employee"), isActive: z.boolean().default(true) }).strict();
export const userUpdateSchema = z.object({ fullName, email, password: passwordRule, role: z.enum(ROLES), isActive: z.boolean() }).partial().strict();

export const taskSchema = z.object({
  title: z.string().trim().min(5, "Task title needs at least 5 characters").max(80, "Task title is too long"),
  description: z.string().trim().min(1, "Add a short description").max(500, "Description is too long"),
  assigneeId: z.string().min(1, "Choose who will do this task"),
  priority: z.enum(PRIORITIES, { errorMap: () => ({ message: "Priority must be Low, Medium or High" }) }),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid due date").refine((s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; }, "Pick a valid due date"),
  status: z.enum(STATUSES, { errorMap: () => ({ message: "Status must be Pending, In Progress, In Review or Completed" }) }),
  projectId: z.string().optional().nullable().transform((v) => v || null), // "" or missing = no project
}).strict();

const oid = z.string().regex(/^[a-f\d]{24}$/i, "That ID is not valid");
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date");
export const teamSchema = z.object({
  name: z.string().trim().min(2, "Team name needs at least 2 characters").max(60),
  description: z.string().trim().max(300).default(""),
  leader: oid.optional().nullable().transform((v) => v || null),
}).strict();
export const projectSchema = z.object({
  name: z.string().trim().min(2, "Project name needs at least 2 characters").max(80),
  description: z.string().trim().max(500).default(""),
  startDate: dateStr, endDate: dateStr,
  status: z.enum(PROJECT_STATUSES).default("Planning"),
  manager: oid.optional().nullable().transform((v) => v || null),
  teams: z.array(oid).max(20).default([]),
}).strict().refine((p) => p.endDate >= p.startDate, { message: "The end date must be after the start date", path: ["endDate"] });
export const commentSchema = z.object({ text: z.string().trim().min(1, "Write a comment").max(500, "Comment is too long") }).strict();

export const employeeSchema = z.object({
  name: z.string().trim().min(3, "Name needs at least 3 characters"),
  email,
  role: z.string().trim().min(1, "Enter a job title"),
  department: z.enum(DEPARTMENTS, { errorMap: () => ({ message: "Choose a department" }) }),
  phone: z.string().trim().refine((v) => v === "" || /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number, or leave it empty").default(""),
}).strict();
export const memberSchema = z.object({ userId: z.string().regex(/^[a-f\d]{24}$/i, "That ID is not valid") }).strict();
export const statusSchema = z.object({ isActive: z.boolean() }).strict();
