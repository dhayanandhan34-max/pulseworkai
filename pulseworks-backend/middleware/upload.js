import path from "path";
import multer from "multer";
import HttpError from "../utils/HttpError.js";

const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"];

// memoryStorage: the file stays in memory, we send it to Cloudinary, nothing is written to disk.
const multerInstance = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    const extOk = ALLOWED_EXT.includes(path.extname(file.originalname).toLowerCase());
    const mimeOk = ALLOWED_MIME.includes(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new HttpError(400, "Only JPG, JPEG, PNG and WEBP pictures are allowed."));
  },
});

// The picture must be sent in a form field called "image".
export const uploadImage = multerInstance.single("image");

// PDF upload for Task 20 Document Q&A (memoryStorage, max 10 MB, PDF only, field name "file").
const pdfInstance = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const extOk = path.extname(file.originalname).toLowerCase() === ".pdf";
    const mimeOk = file.mimetype === "application/pdf";
    if (extOk && mimeOk) return cb(null, true);
    cb(new HttpError(400, "Only PDF documents (.pdf) are allowed."));
  },
});

export const uploadPdf = pdfInstance.single("file");
