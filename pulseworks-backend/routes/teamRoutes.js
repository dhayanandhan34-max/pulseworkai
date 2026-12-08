import { Router } from "express";
import { addMember, createTeam, deleteTeam, getTeam, getTeams, removeMember, updateTeam } from "../controllers/teamController.js";
import { adminOnly, protect } from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.param("userId", validateObjectId);
router.use(protect);

router.get("/", getTeams);                 // admin/manager: all teams, employee: own teams
router.get("/:id", getTeam);
router.post("/", adminOnly, createTeam);   // admins manage teams
router.put("/:id", adminOnly, updateTeam);
router.delete("/:id", adminOnly, deleteTeam);
router.post("/:id/members", adminOnly, addMember);
router.delete("/:id/members/:userId", adminOnly, removeMember);

export default router;
