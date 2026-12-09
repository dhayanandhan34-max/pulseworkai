import logger from "../config/logger.js";

// Logs every HTTP request with method, route, status code, response time, and user id (never secrets/passwords).
export default function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const meta = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      ip: req.ip,
      ...(req.user?.id ? { userId: req.user.id, role: req.user.role } : {}),
    };
    const msg = `${req.method} ${req.originalUrl} ${res.statusCode} (${meta.durationMs}ms)`;
    if (res.statusCode >= 500) logger.error(msg, meta);
    else if (res.statusCode >= 400) logger.warn(msg, meta);
    else logger.http(msg, meta);
  });
  next();
}
