import asyncHandler from "../utils/asyncHandler.js";
import { seedSampleData } from "../utils/seed.js";

// POST /api/reset (admin only): put the sample tasks and people back
export const resetSampleData = asyncHandler(async (_req, res) => {
  await seedSampleData();
  res.json({ message: "Sample data restored." });
});
