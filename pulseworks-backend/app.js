import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import mongoose from "mongoose";
import helmetConfig from "./config/helmetConfig.js";
import corsConfig from "./config/corsConfig.js";
import requestLogger from "./middleware/requestLogger.js";
import sanitize from "./middleware/sanitize.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { cloudinaryReady } from "./config/cloudinary.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import demoEmployeeRoutes from "./routes/demoEmployeeRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import teamRoutes from "./routes/teamRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import fileRoutes from "./routes/fileRoutes.js";
import documentQaRoutes from "./routes/documentQaRoutes.js";
import { aiReady } from "./config/gemini.js";

const app = express();

app.set("trust proxy", 1);             // required behind Render/Vercel reverse proxies for HTTPS, req.ip & rate-limiting
if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    if (req.headers["x-forwarded-proto"] === "http") {
      return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
    }
    next();
  });
}

app.use(helmetConfig);                 // 1. security headers on every response
app.use(cors(corsConfig));             // 2. CORS before the routes
app.use(requestLogger);                // 3. Winston HTTP request logger
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());               // reads the HttpOnly login cookie
app.use(sanitize);                     // 3. remove $operators and HTML from the request

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "connected" : "not connected", uploads: cloudinaryReady() ? "on" : "off", ai: aiReady() ? "on" : "off" })
);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/ai", aiRoutes);                       // AI proxy (rate limited)
app.use("/api/files", fileRoutes);                    // Task 20: PDF upload, list, delete
app.use("/api/document-qa", documentQaRoutes);        // Task 20: RAG Q&A with Pinecone tenant filtering
app.use("/api/demo/employees", demoEmployeeRoutes); // Task 8: in-memory version
app.use("/api", activityRoutes);                 // /api/activities, /api/notifications
app.use("/api", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
