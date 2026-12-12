import mongoose from "mongoose";
import logger from "./logger.js";

// Connects to MongoDB Atlas. The database name defaults to pulseworksDB.
export default async function connectDB() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  const dbName = process.env.MONGO_DB_NAME || process.env.MONGODB_DB_NAME || "pulseworksDB";
  if (!uri) throw new Error("MONGO_URI (or MONGODB_URI) is missing in the .env file.");
  await mongoose.connect(uri, { dbName });
  logger.info(`MongoDB connected: ${mongoose.connection.name}`);
}
