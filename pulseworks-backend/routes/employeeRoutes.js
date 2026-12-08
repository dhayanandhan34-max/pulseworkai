import { Router } from "express";
import { bulkCreateEmployees, createEmployee, deleteEmployee, getEmployee, getEmployees, updateEmployee } from "../controllers/employeeController.js";
import { adminOnly, protect } from "../middleware/auth.js";
import sanitize from "../middleware/sanitize.js";
import { uploadImage } from "../middleware/upload.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);

// Everyone logged in can see the team. Only admins can change it.
router.get("/", getEmployees);
router.post("/", adminOnly, uploadImage, sanitize, createEmployee);
router.post("/bulk", adminOnly, bulkCreateEmployees);
router.get("/:id", getEmployee);
router.put("/:id", adminOnly, uploadImage, sanitize, updateEmployee);
router.delete("/:id", adminOnly, deleteEmployee);

export default router;
