import bcrypt from "bcryptjs";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { AVATAR_LOOK, deleteImage, uploadImage } from "../utils/cloudinaryHelpers.js";
import jwt from "jsonwebtoken";
import { clearAuthCookie, readToken, setAuthCookie } from "../middleware/auth.js";
import { disconnectUser } from "../socket.js";
import { logAudit } from "../config/logger.js";
import { loginSchema, passwordChangeSchema, profileSchema, registerSchema } from "../validators/schemas.js";

// Used when the email is unknown, so the login takes the same time and attackers learn nothing
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = registerSchema.parse(req.body);
  if (await User.exists({ email })) throw new HttpError(409, "An account with this email already exists.");
  // The very first account becomes the admin. Everyone after that is a normal user.
  const role = (await User.countDocuments()) === 0 ? "admin" : "employee";
  const user = await User.create({ fullName, email, password, role }); // password is hashed in the model
  setAuthCookie(res, user); // JWT goes into an HttpOnly cookie
  logAudit({ actor: user.fullName, email: user.email, role: user.role, category: "auth", action: "auth.register", message: `${user.fullName} registered a new ${user.role} account`, ip: req.ip });
  res.status(201).json({ user });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select("+password");
  const ok = user ? await user.checkPassword(password) : (await bcrypt.compare(password, DUMMY_HASH), false);
  if (!ok) {
    logAudit({ actor: user?.fullName || email, email, role: user?.role || "unknown", category: "auth", action: "auth.login_failed", level: "warn", message: `Failed login attempt for ${email}`, ip: req.ip });
    throw new HttpError(401, "Wrong email or password.");
  }
  if (!user.isActive) {
    logAudit({ actor: user.fullName, email: user.email, role: user.role, category: "auth", action: "auth.login_blocked", level: "warn", message: `Deactivated user ${user.fullName} attempted to log in`, ip: req.ip });
    throw new HttpError(403, "This account has been deactivated. Please contact an admin.");
  }
  setAuthCookie(res, user);
  logAudit({ actor: user.fullName, email: user.email, role: user.role, category: "auth", action: "auth.login", message: `${user.fullName} logged in`, ip: req.ip });
  res.json({ user });
});

// POST /api/auth/logout  (clears the cookie and closes this user's sockets)
export const logout = asyncHandler(async (req, res) => {
  try {
    const t = readToken(req);
    const id = t ? jwt.decode(t)?.id : null;
    if (id) {
      disconnectUser(id);
      const u = await User.findById(id, "fullName email role").lean();
      if (u) logAudit({ actor: u.fullName, email: u.email, role: u.role, category: "auth", action: "auth.logout", message: `${u.fullName} logged out`, ip: req.ip });
    }
  } catch { /* ignore */ }
  clearAuthCookie(res);
  res.json({ message: "Logged out." });
});

// GET /api/auth/me
export const me = (req, res) => res.json({ user: req.user });

// PUT /api/auth/me  (change own name)
export const updateMe = asyncHandler(async (req, res) => {
  const { fullName } = profileSchema.parse(req.body);
  req.user.fullName = fullName;
  await req.user.save();
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "auth", action: "auth.profile_update", message: `${req.user.fullName} updated their profile name`, ip: req.ip });
  res.json({ user: req.user });
});

// PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = passwordChangeSchema.parse(req.body);
  const user = await User.findById(req.user.id).select("+password");
  if (!(await user.checkPassword(currentPassword))) throw new HttpError(400, "Your current password is not correct.");
  user.password = newPassword;
  await user.save();
  logAudit({ actor: req.user.fullName, email: req.user.email, role: req.user.role, category: "auth", action: "auth.password_change", message: `${req.user.fullName} changed their password`, ip: req.ip });
  res.json({ message: "Password changed." });
});

// POST /api/auth/profile-image   (form-data, field name: image)
export const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Please choose a picture (form field "image").');
  const user = await User.findById(req.user.id);
  const img = await uploadImage(req.file.buffer, "avatars", AVATAR_LOOK);
  const oldId = user.avatarId;
  user.avatarUrl = img.url;       // Cloudinary secure_url
  user.avatarId = img.publicId;   // Cloudinary public_id
  try { await user.save(); }
  catch (e) { await deleteImage(img.publicId); throw e; } // database failed: do not leave an unused picture behind
  await deleteImage(oldId);       // the previous picture is removed from Cloudinary
  logAudit({ actor: user.fullName, email: user.email, role: user.role, category: "auth", action: "auth.avatar_upload", message: `${user.fullName} updated their profile picture`, ip: req.ip });
  res.json({ user });
});

// DELETE /api/auth/profile-image
export const deleteProfileImage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user.avatarId && !user.avatarUrl) throw new HttpError(404, "You do not have a profile picture.");
  await deleteImage(user.avatarId);
  user.avatarUrl = ""; user.avatarId = "";
  await user.save();
  logAudit({ actor: user.fullName, email: user.email, role: user.role, category: "auth", action: "auth.avatar_delete", message: `${user.fullName} removed their profile picture`, ip: req.ip });
  res.json({ user });
});
