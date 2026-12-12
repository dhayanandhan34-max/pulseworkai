import fs from "fs/promises";
import path from "path";
import asyncHandler from "../utils/asyncHandler.js";
import { seedSampleData } from "../utils/seed.js";
import { LOG_DIR } from "../config/logger.js";

// POST /api/reset (admin only): put the sample tasks and people back
export const resetSampleData = asyncHandler(async (_req, res) => {
  await seedSampleData();
  res.json({ message: "Sample data restored." });
});

// GET /api/logs?file=audit|combined|error&level=&category=&role=&q=&limit=100  (admin only)
export const getLogs = asyncHandler(async (req, res) => {
  const file = req.query.file === "error" ? "error.log" : req.query.file === "combined" ? "combined.log" : "audit.log";
  const level = ["error", "warn", "info", "http", "debug"].includes(req.query.level) ? req.query.level : "";
  const category = ["auth", "task", "project", "team", "user", "ai"].includes(req.query.category) ? req.query.category : "";
  const role = ["admin", "manager", "employee", "unknown"].includes(req.query.role) ? req.query.role : "";
  const q = String(req.query.q || "").trim().toLowerCase().slice(0, 80);
  const limit = Math.min(300, Math.max(1, parseInt(req.query.limit, 10) || 100));

  const target = path.join(LOG_DIR, file);
  let raw = "";
  try { raw = await fs.readFile(target, "utf8"); }
  catch (e) { if (e.code === "ENOENT") return res.json({ file, total: 0, items: [] }); throw e; }

  const parsed = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try { parsed.push(JSON.parse(line)); } catch { /* skip partial/non-JSON line */ }
  }
  parsed.reverse(); // newest first

  const filtered = parsed.filter((entry) => {
    if (level && entry.level !== level) return false;
    if (category && entry.category !== category) return false;
    if (role && entry.actorRole !== role && entry.role !== role) return false;
    if (!q) return true;
    return JSON.stringify(entry).toLowerCase().includes(q);
  });

  res.json({ file, total: filtered.length, items: filtered.slice(0, limit) });
});
