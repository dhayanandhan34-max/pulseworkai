import logger from "../config/logger.js";

// Logs HTTP requests to Winston (combined.log / error.log), skipping noisy health/log-viewer polling.
export default function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    if (req.originalUrl === "/api/health" && res.statusCode < 400) return;
    if (req.originalUrl.startsWith("/api/logs") && res.statusCode < 400) return;
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const meta = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      ip: req.ip,
      ...(req.user?.id ? { userId: req.user.id, userName: req.user.fullName, role: req.user.role } : {}),
    };
    const msg = `${req.method} ${req.originalUrl} ${res.statusCode} (${meta.durationMs}ms)`;
    if (res.statusCode >= 500) logger.error(msg, meta);
    else if (res.statusCode >= 400) logger.warn(msg, meta);
    else logger.http(msg, meta);
  });
  next();
}
