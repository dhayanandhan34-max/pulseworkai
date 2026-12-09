import mongoose from "mongoose";
import logger from "./logger.js";

// Connects to MongoDB Atlas. The database name is always pulseworksDB.
export default async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing in the .env file.");
  await mongoose.connect(uri, { dbName: "pulseworksDB" });
  logger.info(`MongoDB connected: ${mongoose.connection.name}`);
}
