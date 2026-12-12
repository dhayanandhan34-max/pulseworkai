import { Router } from "express";
import { askDocumentQuestion } from "../controllers/documentController.js";
import { protect } from "../middleware/auth.js";
import { aiLimiters, requireAi } from "../middleware/aiRateLimit.js";
import { checkTokenBudget, limitAiBody, oneAtATime } from "../middleware/aiGuard.js";

const router = Router();
router.use(protect);

const gate = [limitAiBody, requireAi, ...aiLimiters, checkTokenBudget, oneAtATime];
router.post("/ask", ...gate, askDocumentQuestion);

export default router;
