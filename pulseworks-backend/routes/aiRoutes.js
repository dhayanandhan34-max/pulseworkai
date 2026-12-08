import { Router } from "express";
import { aiStatus, chat, describeTask, summarizeTask, summarizeText, summarizeWorkload } from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";
import { aiLimiters, requireAi } from "../middleware/aiRateLimit.js";
import { checkTokenBudget, limitAiBody, oneAtATime } from "../middleware/aiGuard.js";
import validateObjectId from "../middleware/validateObjectId.js";

// The browser never talks to Google. It talks to these routes, and this server talks to Google
// with the secret key. Every route needs a login and is rate limited.
const router = Router();
router.param("id", validateObjectId);
router.use(protect);

// Every AI call passes the same gate: small body, AI is on, rate limits, daily token budget, one request at a time.
const gate = [limitAiBody, requireAi, ...aiLimiters, checkTokenBudget, oneAtATime];

router.get("/status", aiStatus);
router.post("/summarize", ...gate, summarizeText);          // Task 14: direct AI Task Auto-Summarizer endpoint
router.post("/tasks/:id/summary", ...gate, summarizeTask);
router.post("/workload-summary", ...gate, summarizeWorkload);
router.post("/chat", ...gate, chat);            // the AI assistant
router.post("/describe", ...gate, describeTask); // "Write it for me" on the task form

export default router;
