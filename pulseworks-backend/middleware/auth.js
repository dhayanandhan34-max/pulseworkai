import jwt from "jsonwebtoken";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";

export const COOKIE_NAME = "pw_token";
const DAY = 24 * 60 * 60 * 1000;

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

// Cookie options for the login cookie (HttpOnly = JavaScript in the browser cannot read it)
export const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  const sameSite = process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax");
  return {
    httpOnly: true,
    secure: isProd || sameSite === "none", // https required for cross-site Vercel <-> Render cookies
    sameSite,
    maxAge: 7 * DAY,
    path: "/",
  };
};
export const setAuthCookie = (res, user) => res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
export const clearAuthCookie = (res) => res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });

// Reads the token from the HttpOnly cookie. A "Authorization: Bearer <token>" header also works (handy in Postman).
export const readToken = (req) => {
  const header = req.headers.authorization || "";
  return req.cookies?.[COOKIE_NAME] || (header.startsWith("Bearer ") ? header.slice(7) : null);
};

export async function userFromToken(token) {
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch (e) { throw new HttpError(401, e.name === "TokenExpiredError" ? "Your session has ended. Please log in again." : "Invalid token. Please log in again."); }
  // Load the user fresh so deleted users, changed roles and deactivation take effect straight away
  const user = await User.findById(payload.id);
  if (!user) throw new HttpError(401, "This account no longer exists.");
  if (!user.isActive) throw new HttpError(403, "This account has been deactivated. Please contact an admin.");
  return user;
}

// AUTHENTICATION (401): who are you?
export const protect = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) throw new HttpError(401, "Please log in first (missing token).");
  req.user = await userFromToken(token);
  next();
});

// AUTHORIZATION (403): are you allowed to do this? Reusable: authorize("admin", "manager")
export const authorize = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, `Your role (${req.user?.role}) is not allowed to do this.`));
export const adminOnly = authorize("admin");
