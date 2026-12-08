import rateLimit from "express-rate-limit";
import { aiLimits, aiReady } from "../config/gemini.js";
import HttpError from "../utils/HttpError.js";

// Do not count a request against anyone's limit when the AI is not even switched on.
export const requireAi = (_req, _res, next) =>
  aiReady() ? next() : next(new HttpError(503, "AI is not set up yet. Ask the admin to add the Gemini key."));

const secondsLeft = (req) => Math.max(1, Math.ceil((new Date(req.rateLimit.resetTime) - Date.now()) / 1000));

// Each limiter is created once, but reads its numbers from the .env file when the server starts.
const make = (name, windowMs, limit, key, message) =>
  rateLimit({
    windowMs, limit,
    standardHeaders: "draft-6",   // RateLimit-Limit / RateLimit-Remaining / RateLimit-Reset headers
    legacyHeaders: false,
    keyGenerator: key,
    handler: (req, res) => res.set("Retry-After", String(secondsLeft(req))).status(429).json({ message: message(secondsLeft(req)), retryAfter: secondsLeft(req), limit: name }),
  });

const { perMinute, perDay, globalPerMinute } = aiLimits();
const perUser = (req) => `user:${req.user.id}`; // runs after the login check, so req.user exists

// 1) one person cannot spam the AI   2) one person has a daily budget   3) everybody together stays under Google's free quota
export const aiLimiters = [
  make("user-minute", 60 * 1000, perMinute, perUser, (s) => `You are asking the AI too fast. Please wait ${s} seconds.`),
  make("user-day", 24 * 60 * 60 * 1000, perDay, perUser, () => "You have used all of your AI summaries for today. Please try again tomorrow."),
  make("global-minute", 60 * 1000, globalPerMinute, () => "everyone", (s) => `The AI is busy because many people are using it. Please try again in ${s} seconds.`),
];
