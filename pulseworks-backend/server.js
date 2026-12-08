import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { cloudinaryReady } from "./config/cloudinary.js";
import { aiReady, geminiConfig } from "./config/gemini.js";
import { seedIfEmpty } from "./utils/seed.js";
import { initSocket } from "./socket.js";
import http from "http";

const { JWT_SECRET, PORT = 5000 } = process.env;
if (!JWT_SECRET || JWT_SECRET.length < 16) {
  console.error("JWT_SECRET is missing or too short (use at least 16 random characters). See .env.example.");
  process.exit(1);
}

connectDB()
  .then(async () => {
    console.log("Cloudinary picture upload:", cloudinaryReady() ? "ready" : "NOT set up (add the keys to .env)");
    console.log("AI summaries (Gemini):", aiReady() ? `ready (model ${geminiConfig().models[0]})` : "NOT set up (add GEMINI_API_KEY to .env)");
    await seedIfEmpty();
    const server = http.createServer(app);
    const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
    initSocket(server, origins); // Socket.IO shares the same port and login cookie
    server.listen(PORT, () => console.log(`PulseWorks API + Socket.IO running on http://localhost:${PORT}`));
  })
  .catch((err) => { console.error("Could not start:", err.message); process.exit(1); });
