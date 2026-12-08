import bcrypt from "bcryptjs";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { AVATAR_LOOK, deleteImage, uploadImage } from "../utils/cloudinaryHelpers.js";
import jwt from "jsonwebtoken";
import { clearAuthCookie, readToken, setAuthCookie } from "../middleware/auth.js";
import { disconnectUser } from "../socket.js";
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
  res.status(201).json({ user });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select("+password");
  const ok = user ? await user.checkPassword(password) : (await bcrypt.compare(password, DUMMY_HASH), false);
  if (!ok) throw new HttpError(401, "Wrong email or password.");
  if (!user.isActive) throw new HttpError(403, "This account has been deactivated. Please contact an admin.");
  setAuthCookie(res, user);
  res.json({ user });
});

// POST /api/auth/logout  (clears the cookie and closes this user's sockets)
export const logout = (req, res) => {
  try { const t = readToken(req); if (t) disconnectUser(jwt.decode(t)?.id); } catch { /* ignore */ }
  clearAuthCookie(res);
  res.json({ message: "Logged out." });
};

// GET /api/auth/me
export const me = (req, res) => res.json({ user: req.user });

// PUT /api/auth/me  (change own name)
export const updateMe = asyncHandler(async (req, res) => {
  const { fullName } = profileSchema.parse(req.body);
  req.user.fullName = fullName;
  await req.user.save();
  res.json({ user: req.user });
});

// PUT /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = passwordChangeSchema.parse(req.body);
  const user = await User.findById(req.user.id).select("+password");
  if (!(await user.checkPassword(currentPassword))) throw new HttpError(400, "Your current password is not correct.");
  user.password = newPassword;
  await user.save();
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
  res.json({ user });
});

// DELETE /api/auth/profile-image
export const deleteProfileImage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user.avatarId && !user.avatarUrl) throw new HttpError(404, "You do not have a profile picture.");
  await deleteImage(user.avatarId);
  user.avatarUrl = ""; user.avatarId = "";
  await user.save();
  res.json({ user });
});
