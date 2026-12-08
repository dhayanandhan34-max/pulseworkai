import { Router } from "express";
import { getActivities, getNotifications, readAll, readOne } from "../controllers/activityController.js";
import { protect } from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);
router.get("/activities", getActivities);
router.get("/notifications", getNotifications);
router.put("/notifications/read-all", readAll);
router.put("/notifications/:id/read", readOne);
export default router;
