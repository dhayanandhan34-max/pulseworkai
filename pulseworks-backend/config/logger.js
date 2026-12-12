import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import winston from "winston";

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOG_DIR = path.resolve(__dirname, "..", "logs");
fs.mkdirSync(LOG_DIR, { recursive: true });

const consoleFormat = printf(({ timestamp: ts, level, message, stack, ...meta }) => {
  const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
  return `${ts} [${level}]: ${stack || message}${extra}`;
});

const fileFormat = combine(timestamp({ format: "YYYY-MM-DD HH:mm:ss" }), errors({ stack: true }), json());

const onlyAudit = winston.format((info) => (info.isAudit ? info : false));

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === "test" ? "warn" : "http"),
  defaultMeta: { service: "pulseworks-backend" },
  transports: [
    new winston.transports.File({
      filename: path.join(LOG_DIR, "error.log"),
      level: "error",
      format: fileFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(LOG_DIR, "combined.log"),
      format: fileFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join(LOG_DIR, "audit.log"),
      level: "info",
      format: combine(onlyAudit(), fileFormat),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.Console({
      silent: process.env.NODE_ENV === "test" && process.env.LOG_CONSOLE !== "true",
      format: combine(colorize(), timestamp({ format: "HH:mm:ss" }), errors({ stack: true }), consoleFormat),
    }),
  ],
});

// Records a human-readable employee/user action to Winston (logs/audit.log + logs/combined.log).
export function logAudit({ actor, role, email, action, category = "general", message, target = "", ip = "", level = "info", details = null }) {
  logger.log(level, message, {
    isAudit: true,
    category,
    action,
    actorName: actor || "Unknown",
    actorEmail: email || "",
    actorRole: role || "unknown",
    ...(target ? { target } : {}),
    ...(ip ? { ip } : {}),
    ...(details ? { details } : {}),
  });
}

export default logger;
