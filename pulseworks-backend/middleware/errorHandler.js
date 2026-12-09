import { ZodError } from "zod";
import logger from "../config/logger.js";

export const notFound = (_req, res) => res.status(404).json({ message: "This API route does not exist." });

// One place that turns every error into a clear JSON message.
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) return res.status(400).json({ message: err.issues[0]?.message || "Please check the form.", errors: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })) });
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ message: "That picture is too big. The limit is 2 MB." });
  if (err.code === "LIMIT_UNEXPECTED_FILE") return res.status(400).json({ message: 'Send the picture in a form field called "image".' });
  if (err.name === "MulterError") return res.status(400).json({ message: "The picture could not be read." });
  if (err.code === 11000) return res.status(409).json({ message: "This email is already in use." });
  if (err.name === "ValidationError") return res.status(400).json({ message: Object.values(err.errors)[0]?.message || "Invalid data." });
  if (err.name === "CastError") return res.status(400).json({ message: "That ID is not valid." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "The request body is not valid JSON." });
  if (err.status) {
    if (err.status >= 500) logger.error(err.message, { status: err.status, method: req.method, url: req.originalUrl });
    return res.status(err.status).json({ message: err.message });
  }
  logger.error("Unhandled server error", { error: err.message, stack: err.stack, method: req.method, url: req.originalUrl });
  res.status(500).json({ message: "Something went wrong on the server." });
}
