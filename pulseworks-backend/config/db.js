import mongoose from "mongoose";

// Connects to MongoDB Atlas. The database name is always pulseworksDB.
export default async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing in the .env file.");
  await mongoose.connect(uri, { dbName: "pulseworksDB" });
  console.log(`MongoDB Atlas connected: ${mongoose.connection.name}`);
}
