import { v2 as cloudinary } from "cloudinary";
import { configureCloudinary, cloudinaryReady } from "../config/cloudinary.js";
import HttpError from "./HttpError.js";
import logger from "../config/logger.js";

export const AVATAR_LOOK = [{ width: 300, height: 300, crop: "fill", gravity: "auto" }, { quality: "auto" }];
export const PICTURE_LOOK = [{ width: 1400, crop: "limit" }, { quality: "auto" }];

// Upload an image Buffer (from multer memoryStorage). Returns { url, publicId }.
export function uploadImage(buffer, folder, transformation) {
  if (!cloudinaryReady()) throw new HttpError(503, "Photo upload is not set up yet. Add the Cloudinary keys to the .env file.");
  configureCloudinary();
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `pulseworks/${folder}`, resource_type: "image", transformation }, (err, result) =>
        err ? reject(new HttpError(502, "Cloudinary could not save the picture. Please try again.")) : resolve({ url: result.secure_url, publicId: result.public_id })
      )
      .end(buffer);
  });
}

// Delete an old image so Cloudinary does not fill up with unused pictures.
export async function deleteImage(publicId) {
  if (!publicId || !cloudinaryReady()) return;
  configureCloudinary();
  try { await cloudinary.uploader.destroy(publicId, { resource_type: "image" }); }
  catch (e) { logger.warn("Could not delete picture from Cloudinary", { publicId, error: e.message }); }
}

// Upload a PDF document Buffer to Cloudinary (resource_type: "raw").
export function uploadRawFile(buffer, folder, originalName = "document.pdf") {
  if (!cloudinaryReady()) throw new HttpError(503, "File upload is not set up yet. Add the Cloudinary keys to the .env file.");
  configureCloudinary();
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: `pulseworks/${folder}`, resource_type: "raw", public_id: `${Date.now()}-${safeName}` },
        (err, result) =>
          err
            ? reject(new HttpError(502, "Cloudinary could not save the document. Please try again."))
            : resolve({ url: result.secure_url, publicId: result.public_id })
      )
      .end(buffer);
  });
}

export async function deleteRawFile(publicId) {
  if (!publicId || !cloudinaryReady()) return;
  configureCloudinary();
  try { await cloudinary.uploader.destroy(publicId, { resource_type: "raw" }); }
  catch (e) { logger.warn("Could not delete document from Cloudinary", { publicId, error: e.message }); }
}
