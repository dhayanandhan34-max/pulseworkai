import mongoose from "mongoose";
import HttpError from "../utils/HttpError.js";

// Use with router.param("id", validateObjectId). Bad ids never reach the database.
export default function validateObjectId(_req, _res, next, id) {
  if (!mongoose.isValidObjectId(id) || String(id).length !== 24) return next(new HttpError(400, "That ID is not valid."));
  next();
}
