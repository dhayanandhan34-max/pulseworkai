import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod = null;

export async function connectTestDB() {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "jest-test-jwt-secret-key-min-16-chars";
  process.env.NODE_ENV = "test";
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { dbName: "pulseworksTestDB" });
}

export async function clearTestDB() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

export async function closeTestDB() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}
