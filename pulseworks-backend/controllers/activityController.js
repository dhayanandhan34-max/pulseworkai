import Activity from "../models/Activity.js";
import asyncHandler from "../utils/asyncHandler.js";
import HttpError from "../utils/HttpError.js";
import { shapeActivity } from "../utils/activity.js";

const POP = { path: "performedBy", select: "fullName avatarUrl" };

// GET /api/activities?limit=20   Recent activity. Admin: everything. Others: only what concerns them.
export const getActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const filter = req.user.role === "admin" ? {} : { $or: [{ targetUsers: req.user._id }, { performedBy: req.user._id }] };
  const rows = await Activity.find(filter).sort({ createdAt: -1 }).limit(limit).populate(POP);
  res.json(rows.map((a) => shapeActivity(a, req.user.id)));
});

// GET /api/notifications   the notifications of the logged-in user + how many are unread
export const getNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const [rows, unread] = await Promise.all([
    Activity.find({ targetUsers: req.user._id }).sort({ createdAt: -1 }).limit(limit).populate(POP),
    Activity.countDocuments({ targetUsers: req.user._id, readBy: { $ne: req.user._id } }),
  ]);
  res.json({ unread, items: rows.map((a) => shapeActivity(a, req.user.id)) });
});

// PUT /api/notifications/read-all
export const readAll = asyncHandler(async (req, res) => {
  await Activity.updateMany({ targetUsers: req.user._id, readBy: { $ne: req.user._id } }, { $addToSet: { readBy: req.user._id } });
  res.json({ message: "All notifications marked as read." });
});

// PUT /api/notifications/:id/read
export const readOne = asyncHandler(async (req, res) => {
  const a = await Activity.findOneAndUpdate({ _id: req.params.id, targetUsers: req.user._id }, { $addToSet: { readBy: req.user._id } });
  if (!a) throw new HttpError(404, "Notification not found.");
  res.json({ message: "Marked as read." });
});
