import { Router } from "express";
import { createUser, deleteUser, getDirectory, getUser, getUsers, setUserStatus, updateUser } from "../controllers/userController.js";
import { adminOnly, protect } from "../middleware/auth.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);

router.get("/directory", getDirectory); // every logged-in role (names only)

// everything below needs the admin role
router.use(adminOnly);
router.route("/").get(getUsers).post(createUser);
router.put("/:id/status", setUserStatus);
router.route("/:id").get(getUser).put(updateUser).delete(deleteUser);

export default router;
