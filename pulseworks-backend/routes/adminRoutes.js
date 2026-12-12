import { Router } from "express";
import { getLogs, resetSampleData } from "../controllers/adminController.js";
import { adminOnly, protect } from "../middleware/auth.js";

const router = Router();
router.post("/reset", protect, adminOnly, resetSampleData);
router.get("/logs", protect, adminOnly, getLogs);
export default router;
