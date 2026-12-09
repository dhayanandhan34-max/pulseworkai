import Task from "../models/Task.js";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Team from "../models/Team.js";
import Project from "../models/Project.js";
import Activity from "../models/Activity.js";
import { deleteImage } from "./cloudinaryHelpers.js";
import logger from "../config/logger.js";

const inDays = (n) => {
  const d = new Date(Date.now() + n * 86400000);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

// Demo accounts (password for all three: Pulse@123). Created only if the email is not used yet.
export const DEMO_PASSWORD = "Pulse@123";
const DEMO = [
  { fullName: "Aarav Admin", email: "admin@pulseworks.io", role: "admin" },
  { fullName: "Meera Manager", email: "manager@pulseworks.io", role: "manager" },
  { fullName: "Evan Employee", email: "employee@pulseworks.io", role: "employee" },
  { fullName: "Nila Employee", email: "nila@pulseworks.io", role: "employee" },
];

async function ensureDemoUsers() {
  const out = {};
  for (const d of DEMO) {
    out[d.role + (d.email.startsWith("nila") ? "2" : "")] = (await User.findOne({ email: d.email })) || (await User.create({ ...d, password: DEMO_PASSWORD }));
  }
  return out;
}

// Wipes tasks, teams, projects, activity and directory people, then puts sample data back.
export async function seedSampleData() {
  const [oldTasks, oldPeople] = await Promise.all([Task.find({}, "attachmentId"), Employee.find({}, "photoId")]);
  await Promise.all([...oldTasks.map((t) => deleteImage(t.attachmentId)), ...oldPeople.map((e) => deleteImage(e.photoId))]);
  await Promise.all([Task.deleteMany({}), Employee.deleteMany({}), Team.deleteMany({}), Project.deleteMany({}), Activity.deleteMany({})]);

  const u = await ensureDemoUsers();
  await Employee.insertMany([
    { name: "Priya Raman", email: "priya@pulseworks.io", role: "Product Manager", department: "Operations", phone: "9840012345" },
    { name: "Arjun Mehta", email: "arjun@pulseworks.io", role: "Frontend Developer", department: "Engineering", phone: "9876543210" },
    { name: "Sana Iqbal", email: "sana@pulseworks.io", role: "UI Designer", department: "Design", phone: "" },
  ]);
  const team = await Team.create({ name: "Web Squad", description: "Builds the PulseWorks website", leader: u.manager.id, members: [u.manager.id, u.employee.id, u.employee2.id] });
  const project = await Project.create({
    name: "Website Launch", description: "Ship the new PulseWorks site.", startDate: inDays(-10), endDate: inDays(30),
    status: "Active", manager: u.manager.id, teams: [team.id], createdBy: u.manager.id,
  });
  await Task.insertMany([
    { title: "Write the text for the home page", description: "Check the main heading and feature list with the design team.", assigneeId: u.employee.id, project: project.id, priority: "High", dueDate: inDays(2), status: "In Progress", createdBy: u.manager.id },
    { title: "Fix the login form messages", description: "Show a clear message when the email is empty or wrong.", assigneeId: u.employee2.id, project: project.id, priority: "Medium", dueDate: inDays(5), status: "Pending", createdBy: u.manager.id },
    { title: "Share the brand colours", description: "Send the colour list and logo files to the team.", assigneeId: u.employee.id, project: project.id, priority: "Low", dueDate: inDays(-1), status: "Completed", createdBy: u.manager.id },
    { title: "Review the pricing page", description: "Read the page once and list anything that is unclear.", assigneeId: u.manager.id, project: project.id, priority: "Medium", dueDate: inDays(-2), status: "In Review", createdBy: u.admin.id },
  ]);
}

export async function seedIfEmpty() {
  // Old databases had the role "user". It is now "employee".
  await User.collection.updateMany({ role: "user" }, { $set: { role: "employee" } });
  await User.collection.updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });
  if (process.env.SEED_DEMO === "false") return;
  if ((await User.countDocuments()) === 0) {
    await seedSampleData();
    logger.info(`Demo accounts created (password ${DEMO_PASSWORD}): admin@pulseworks.io, manager@pulseworks.io, employee@pulseworks.io`);
  }
}
