const multer = require("multer");
const path = require("path");
const fs = require("fs");

const root = path.join(__dirname, "..", "uploads", "resources");
fs.mkdirSync(root, { recursive: true });

const allowed = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation"
]);
const allowedExtensions = new Set([".pdf", ".doc", ".docx", ".ppt", ".pptx"]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, root),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${require("crypto").randomUUID()}${ext}`);
  }
});

const maxSize = Number(process.env.MAX_FILE_SIZE_MB || 15) * 1024 * 1024;

const uploadResource = multer({
  storage,
  limits: { fileSize: maxSize, files: 1 },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(file.mimetype) || !allowedExtensions.has(extension)) {
      return cb(new Error("Only PDF, DOC, DOCX, PPT and PPTX files are allowed."));
    }
    cb(null, true);
  }
});

module.exports = { uploadResource };