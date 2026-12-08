import { z } from "zod";
import { isRealDate, todayISO } from "@/lib/utils";

export const PRIORITIES = ["Low", "Medium", "High"];
export const STATUSES = ["Pending", "In Progress", "In Review", "Completed"];
export const PROJECT_STATUSES = ["Planning", "Active", "On Hold", "Completed"];
export const ROLES = ["admin", "manager", "employee"];
export const ROLE_LABEL = { admin: "Admin", manager: "Manager", employee: "Employee" };
export const DEPARTMENTS = ["Engineering", "Design", "Operations", "Sales", "HR"];

// Task validation. Past dates are rejected when creating, allowed when editing old tasks.
export const makeTaskSchema = ({ allowPast = false } = {}) =>
  z.object({
    title: z.string().trim().min(1, "Give the task a title").min(5, "Use at least 5 characters").max(80, "Keep the title under 80 characters"),
    description: z.string().trim().min(1, "Add a short description").max(500, "Keep it under 500 characters"),
    assigneeId: z.string().min(1, "Choose who will do this task"),
    priority: z.enum(PRIORITIES, { errorMap: () => ({ message: "Choose a priority" }) }),
    dueDate: z.string().min(1, "Pick a due date")
      .refine((d) => !d || isRealDate(d), "Pick a real date")
      .refine((d) => !d || !isRealDate(d) || allowPast || d >= todayISO(), "The due date can't be in the past"),
    status: z.enum(STATUSES, { errorMap: () => ({ message: "Choose a status" }) }),
    projectId: z.string().optional(),
  });

// Employee validation. `otherEmails` blocks duplicates.
export const makeEmployeeSchema = (otherEmails = []) =>
  z.object({
    name: z.string().trim().min(1, "Enter the person's name").min(3, "Use at least 3 characters"),
    email: z.string().trim().min(1, "Enter an email").email("That email doesn't look right")
      .refine((e) => !otherEmails.includes(e.toLowerCase()), "This email is already used by someone in the team"),
    role: z.string().trim().min(1, "Enter a job title"),
    department: z.enum(DEPARTMENTS, { errorMap: () => ({ message: "Choose a department" }) }),
    phone: z.string().trim().refine((v) => v === "" || /^[6-9]\d{9}$/.test(v), "Enter a 10-digit mobile number, or leave it empty"),
  });
