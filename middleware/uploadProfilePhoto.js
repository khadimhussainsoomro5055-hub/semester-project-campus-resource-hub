const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const root = path.join(__dirname, "..", "uploads", "profile-photos");
fs.mkdirSync(root, { recursive: true });

const mimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const extensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const uploadProfilePhoto = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, root),
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!mimeTypes.has(file.mimetype) || !extensions.has(extension)) {
      const error = new Error("Profile photos must be JPG, PNG or WebP images.");
      error.code = "INVALID_PROFILE_PHOTO";
      return callback(error);
    }
    callback(null, true);
  }
});

module.exports = { uploadProfilePhoto };
