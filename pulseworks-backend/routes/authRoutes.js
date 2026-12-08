import { Router } from "express";
import rateLimit from "express-rate-limit";
import { changePassword, deleteProfileImage, login, logout, me, register, updateMe, uploadProfileImage } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const router = Router();

// Slows down people who try many passwords
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

router.post("/register", limiter, register);
router.post("/login", limiter, login);
router.post("/logout", logout);
router.get("/me", protect, me);
router.put("/me", protect, updateMe);
router.put("/password", protect, limiter, changePassword);
router.post("/profile-image", protect, uploadImage, uploadProfileImage);
router.delete("/profile-image", protect, deleteProfileImage);

export default router;
