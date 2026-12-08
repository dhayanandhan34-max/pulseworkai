import { Router } from "express";
import { addComment, createTask, deleteTask, getTask, getTasks, updateTask } from "../controllers/taskController.js";
import { adminOnly, authorize, protect } from "../middleware/auth.js";
import sanitize from "../middleware/sanitize.js";
import { uploadImage } from "../middleware/upload.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);

// Multipart form fields are only available after multer runs, so sanitize again after it
router.get("/", getTasks);                                                      // role decides which tasks you get
router.post("/", authorize("admin", "manager"), uploadImage, sanitize, createTask); // admin + manager create
router.get("/:id", getTask);
router.put("/:id", uploadImage, sanitize, updateTask);                           // permission is checked per task in the controller
router.post("/:id/comments", addComment);
router.delete("/:id", adminOnly, deleteTask);                                    // only admin deletes

export default router;
