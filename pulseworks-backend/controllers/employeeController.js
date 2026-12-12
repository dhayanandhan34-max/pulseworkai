import Employee from "../models/Employee.js";
import Task from "../models/Task.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { AVATAR_LOOK, deleteImage, uploadImage } from "../utils/cloudinaryHelpers.js";
import { employeeSchema } from "../validators/schemas.js";
import { logAudit } from "../config/logger.js";

const findEmployee = async (id) => {
  const e = await Employee.findById(id);
  if (!e) throw new HttpError(404, "Person not found.");
  return e;
};
const split = (body) => { const { removeImage, ...fields } = body; return { fields, removeImage: removeImage === "true" || removeImage === true }; };

export const getEmployees = asyncHandler(async (_req, res) => res.json(await Employee.find().sort({ createdAt: 1 })));
export const getEmployee = asyncHandler(async (req, res) => res.json(await findEmployee(req.params.id)));

export const createEmployee = asyncHandler(async (req, res) => {
  const data = employeeSchema.parse(split(req.body).fields);
  const emp = new Employee(data);
  if (req.file) {
    const img = await uploadImage(req.file.buffer, "team", AVATAR_LOOK);
    emp.photoUrl = img.url; emp.photoId = img.publicId;
  }
  try { await emp.save(); }
  catch (e) { await deleteImage(emp.photoId); throw e; }
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: "directory.created", message: `${req.user.fullName} added ${emp.name} to directory`, target: emp.email, ip: req.ip });
  res.status(201).json(emp);
});

// Add many people at once (used by "Add sample people"). Existing emails are skipped.
export const bulkCreateEmployees = asyncHandler(async (req, res) => {
  if (!Array.isArray(req.body) || req.body.length > 50) throw new HttpError(400, "Send a list of up to 50 people.");
  const have = new Set((await Employee.find({}, "email")).map((e) => e.email));
  const fresh = [];
  for (const item of req.body) {
    const p = employeeSchema.safeParse({ phone: "", department: "Operations", ...item });
    if (p.success && !have.has(p.data.email)) { fresh.push(p.data); have.add(p.data.email); }
  }
  const added = fresh.length ? await Employee.insertMany(fresh) : [];
  res.status(201).json({ added: added.length });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const emp = await findEmployee(req.params.id);
  const { fields, removeImage } = split(req.body);
  emp.set(employeeSchema.partial().parse(fields));
  let oldId = "";
  if (req.file) {
    const img = await uploadImage(req.file.buffer, "team", AVATAR_LOOK);
    oldId = emp.photoId;
    emp.photoUrl = img.url; emp.photoId = img.publicId;
  } else if (removeImage) {
    oldId = emp.photoId;
    emp.photoUrl = ""; emp.photoId = "";
  }
  await emp.save();
  await deleteImage(oldId);
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: "directory.updated", message: `${req.user.fullName} updated directory entry for ${emp.name}`, target: emp.email, ip: req.ip });
  res.json(emp);
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  const emp = await findEmployee(req.params.id);
  if (await Task.exists({ assigneeId: emp.id })) throw new HttpError(409, "This person still has tasks. Give those tasks to someone else first.");
  await deleteImage(emp.photoId);
  await emp.deleteOne();
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "user", action: "directory.deleted", message: `${req.user.fullName} removed ${emp.name} from directory`, target: emp.email, ip: req.ip });
  res.json({ message: "Person deleted." });
});
