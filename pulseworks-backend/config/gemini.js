// Google AI Studio (Gemini API) settings. Everything comes from the .env file.
// The key is only ever used on the server. It is never sent to the browser.
export const aiReady = () => Boolean(process.env.GEMINI_API_KEY);

export const geminiConfig = () => ({
  apiKey: process.env.GEMINI_API_KEY,
  // Google retires model names now and then, so the model is a setting, not hard-coded.
  // If the main model is unknown (404) or busy (429), the fallbacks are tried in order.
  models: [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.1-flash-lite,gemini-3.5-flash").split(","),
  ].map((m) => m.trim()).filter(Boolean).filter((m, i, a) => a.indexOf(m) === i),
  embeddingModels: [
    process.env.GEMINI_EMBEDDING_MODEL || "text-embedding-004",
    "gemini-embedding-001",
  ].map((m) => m.trim()).filter(Boolean).filter((m, i, a) => a.indexOf(m) === i),
  baseUrl: (process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, ""),
  timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 20000,
});

// How often people may use the AI features (see middleware/aiRateLimit.js)
export const aiLimits = () => ({
  perMinute: Number(process.env.AI_USER_PER_MIN) || 5,   // per logged-in user
  perDay: Number(process.env.AI_USER_PER_DAY) || 40,     // per logged-in user
  globalPerMinute: Number(process.env.AI_GLOBAL_PER_MIN) || 10, // everybody together (protects Google's free quota)
  tokensPerDay: Number(process.env.AI_USER_TOKENS_PER_DAY) || 20000, // AI "tokens" per logged-in user per day
});
