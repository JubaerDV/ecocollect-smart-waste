import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import env from "../config/env.js";
import { verifyToken } from "../middleware/auth.js";
import { badRequest } from "../utils/http.js";

const router = Router();

const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };
const MAX_SIZE = 2 * 1024 * 1024; // 2 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) return cb(badRequest("Only JPG, PNG, WEBP or GIF images are allowed"));
    cb(null, true);
  },
});

const useCloudinary = Boolean(env.cloudinary.cloud_name && env.cloudinary.api_key && env.cloudinary.api_secret);
if (useCloudinary) cloudinary.config(env.cloudinary);

/** check the real file signature, not only the mimetype sent by the browser */
function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const hex = buf.subarray(0, 12).toString("hex");
  return (
    hex.startsWith("ffd8ff") || // jpg
    hex.startsWith("89504e47") || // png
    hex.startsWith("47494638") || // gif
    (hex.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP") // webp
  );
}

function uploadToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "image" }, (err, result) =>
      err ? reject(err) : resolve(result.secure_url)
    );
    stream.end(buffer);
  });
}

const FOLDERS = ["categories", "profiles", "waste", "collection-proof", "misc"];

// POST /api/upload   (multipart/form-data, field "image", optional field "folder")
router.post("/", verifyToken, upload.single("image"), async (req, res) => {
  if (!req.file) throw badRequest("Please choose an image file");
  if (!looksLikeImage(req.file.buffer)) throw badRequest("The file is not a valid image");

  const folder = FOLDERS.includes(req.body.folder) ? req.body.folder : "misc";

  let url;
  if (useCloudinary) {
    url = await uploadToCloudinary(req.file.buffer, `smart-waste/${folder}`);
  } else {
    // local fallback (development) — files are served from /uploads
    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ALLOWED[req.file.mimetype]}`;
    const dir = path.resolve("uploads", folder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), req.file.buffer);
    url = `${env.serverUrl}/uploads/${folder}/${name}`;
  }
  res.status(201).json({ url });
});

export default router;
