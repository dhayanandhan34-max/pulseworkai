import { Router } from "express";
import { deleteDocument, listDocuments, uploadDocument } from "../controllers/documentController.js";
import { protect } from "../middleware/auth.js";
import { uploadPdf } from "../middleware/upload.js";
import validateObjectId from "../middleware/validateObjectId.js";

const router = Router();
router.param("id", validateObjectId);
router.use(protect);

router.post("/upload", uploadPdf, uploadDocument);
router.get("/", listDocuments);
router.delete("/:id", deleteDocument);

export default router;
