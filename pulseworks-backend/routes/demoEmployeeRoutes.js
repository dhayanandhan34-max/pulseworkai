import { Router } from "express";
import { create, getOne, list, remove, update } from "../controllers/demoEmployeeController.js";

// TASK 8: employee API on an in-memory array. Public on purpose so it is easy to test in Postman.
const router = Router();
router.route("/").get(list).post(create);
router.route("/:id").get(getOne).put(update).delete(remove);

export default router;
