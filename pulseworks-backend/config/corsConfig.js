import HttpError from "../utils/HttpError.js";

// Only these websites may call the API from a browser.
export const getAllowedOrigins = () => {
  const raw = [process.env.CLIENT_URL, process.env.FRONTEND_ORIGIN].filter(Boolean).join(",");
  const list = (raw || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return [...new Set(list)];
};

const corsConfig = {
  origin(origin, callback) {
    // Postman and server-to-server calls send no Origin header, so they are allowed.
    const allowedOrigins = getAllowedOrigins();
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(new HttpError(403, `CORS blocked: ${origin} is not allowed to use this API.`));
  },
  credentials: true,                              // lets the browser send the HttpOnly login cookie
  methods: ["GET", "POST", "PUT", "DELETE"],      // PATCH, HEAD etc. are not allowed
  allowedHeaders: ["Content-Type", "Authorization"], // other request headers are refused
  // lets the browser read the rate-limit headers of the AI routes
  exposedHeaders: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset", "Retry-After"],
  optionsSuccessStatus: 204,
};

export default corsConfig;
