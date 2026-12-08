const multer = require("multer");
const path = require("path");
const fs = require("fs");

const root = path.join(__dirname, "..", "uploads", "resources");
const coverRoot = path.join(__dirname, "..", "uploads", "resource-covers");
fs.mkdirSync(root, { recursive: true });
fs.mkdirSync(coverRoot, { recursive: true });

const allowed = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation"
]);
const allowedExtensions = new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx"]);
const allowedCoverTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedCoverExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const storage = multer.diskStorage({
  destination: (_req, file, cb) => cb(null, file.fieldname === "coverImage" ? coverRoot : root),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${require("crypto").randomUUID()}${ext}`);
  }
});

const maxSize = Number(process.env.MAX_FILE_SIZE_MB || 15) * 1024 * 1024;

const uploadResource = multer({
  storage,
  limits: { fileSize: maxSize, files: 2 },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (file.fieldname === "coverImage") {
      if (!allowedCoverTypes.has(file.mimetype) || !allowedCoverExtensions.has(extension)) {
        return cb(new Error("Cover photos must be JPG, PNG or WebP images."));
      }
      return cb(null, true);
    }
    if (file.fieldname !== "resourceFile") {
      return cb(new Error("Unexpected upload field."));
    }
    if (!allowed.has(file.mimetype) || !allowedExtensions.has(extension)) {
      return cb(new Error("Only PDF, DOC, DOCX, PPT and PPTX files are allowed."));
    }
    cb(null, true);
  }
});

module.exports = { uploadResource };