import { Router } from "express";
import { resetSampleData } from "../controllers/adminController.js";
import { adminOnly, protect } from "../middleware/auth.js";

const router = Router();
router.post("/reset", protect, adminOnly, resetSampleData);
export default router;
