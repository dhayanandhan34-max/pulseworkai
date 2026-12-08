import { Router } from "express";
import { createProject, deleteProject, getProject, getProjects, updateProject } from "../controllers/projectController.js";
import { adminOnly, authorize, protect } from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);

router.get("/", getProjects);   // each role only sees its own projects
router.get("/:id", getProject);
router.post("/", authorize("admin", "manager"), createProject);
router.put("/:id", authorize("admin", "manager"), updateProject);
router.delete("/:id", adminOnly, deleteProject);

export default router;
