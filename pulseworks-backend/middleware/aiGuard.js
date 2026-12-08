import HttpError from "../utils/HttpError.js";
import { AI_INPUT } from "../utils/aiSafety.js";
import { aiLimits } from "../config/gemini.js";

// 1) The request body of an AI call must be small. (The whole API allows 100 KB, the AI only needs a few KB.)
export const limitAiBody = (req, _res, next) => {
  const size = Number(req.headers["content-length"]) || 0;
  if (size > AI_INPUT.requestBytes) return next(new HttpError(413, "That request is too big for the AI. Please send a shorter question."));
  next();
};

// 2) One AI request at a time per person. Stops people from firing many slow requests at once.
const inFlight = new Set();
export const oneAtATime = (req, res, next) => {
  const id = req.user.id;
  if (inFlight.has(id)) return next(new HttpError(429, "Please wait for the AI to finish your last request."));
  inFlight.add(id);
  let freed = false;
  const free = () => { if (!freed) { freed = true; inFlight.delete(id); } };
  res.on("finish", free);
  res.on("close", free);
  next();
};

// 3) A daily budget of AI "tokens" for each person (Google counts tokens, not only requests).
//    Memory only: it starts again when the server restarts, which is fine for this project.
const used = new Map(); // userId -> { day, tokens }
const day = () => new Date().toISOString().slice(0, 10);
const entry = (id) => {
  const e = used.get(id);
  if (e && e.day === day()) return e;
  const fresh = { day: day(), tokens: 0 };
  used.set(id, fresh);
  if (used.size > 5000) used.delete(used.keys().next().value); // never grow forever
  return fresh;
};
export const tokenBudget = (id) => {
  const { tokensPerDay } = aiLimits();
  return { limit: tokensPerDay, used: entry(id).tokens, left: Math.max(0, tokensPerDay - entry(id).tokens) };
};
export const checkTokenBudget = (req, _res, next) =>
  tokenBudget(req.user.id).left > 0 ? next() : next(new HttpError(429, "You have used your AI allowance for today. Please try again tomorrow."));
export const addTokens = (id, n) => { entry(id).tokens += Math.max(0, Math.round(Number(n) || 0)); };
