const fs = require("fs");
const path = require("path");
const db = require("../config/database");

function removeUploadedFile(filePath) {
  fs.unlink(filePath, error => {
    if (error && error.code !== "ENOENT") {
      console.error("Failed to remove incomplete resource upload:", error.message);
    }
  });
}

exports.create = async (req, res, next) => {
  const resourceFile = req.files?.resourceFile?.[0];
  const coverImage = req.files?.coverImage?.[0];
  try {
    if (!resourceFile) {
      if (coverImage) removeUploadedFile(coverImage.path);
      return res.status(400).json({ success: false, message: "Select a resource file." });
    }
    if (coverImage && coverImage.size > 2 * 1024 * 1024) {
      removeUploadedFile(resourceFile.path);
      removeUploadedFile(coverImage.path);
      return res.status(400).json({ success: false, message: "Cover photos must be smaller than 2 MB." });
    }
    const { title, description = "", category_id, course = "", department = "", semester = "" } = req.body;
    if (!title || !category_id) {
      removeUploadedFile(resourceFile.path);
      if (coverImage) removeUploadedFile(coverImage.path);
      return res.status(400).json({ success: false, message: "Title and category are required." });
    }
    const [result] = await db.execute(
      `INSERT INTO resources
       (user_id, category_id, title, description, course, department, semester, original_file_name, stored_file_name,
        file_path, cover_path, mime_type, file_size, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [req.session.user.id, Number(category_id), title.trim(), description.trim(), course.trim(), department.trim(), semester,
       resourceFile.originalname, resourceFile.filename, path.relative(path.join(__dirname, ".."), resourceFile.path),
       coverImage ? path.relative(path.join(__dirname, ".."), coverImage.path) : null,
       resourceFile.mimetype, resourceFile.size]
    );
    res.status(201).json({ success: true, message: "Resource uploaded and submitted for admin approval.", resourceId: result.insertId });
  } catch (error) {
    removeUploadedFile(resourceFile.path);
    if (coverImage) removeUploadedFile(coverImage.path);
    next(error);
  }
};

exports.listApproved = async (req, res, next) => {
  try {
    const search = `%${String(req.query.search || "").trim()}%`;
    const category = req.query.category ? Number(req.query.category) : null;
    const [rows] = await db.execute(
      `SELECT r.id, r.title, r.description, r.course, r.department, r.semester, r.original_file_name, r.cover_path,
              r.file_size, r.download_count, r.created_at, c.name AS category,
              u.full_name AS uploader
       FROM resources r JOIN categories c ON c.id = r.category_id JOIN users u ON u.id = r.user_id
       WHERE r.status = 'approved' AND (r.title LIKE ? OR r.course LIKE ? OR r.description LIKE ?)
         AND (? IS NULL OR r.category_id = ?)
       ORDER BY r.created_at DESC`,
      [search, search, search, category, category]
    );
    res.json({
      success: true,
      resources: rows.map(({ cover_path, ...resource }) => ({
        ...resource,
        coverUrl: cover_path ? `/api/resources/${resource.id}/cover` : null
      }))
    });
  } catch (error) { next(error); }
};

exports.myUploads = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT r.id, r.title, r.description, r.course, r.department, r.semester, r.original_file_name,
              r.cover_path, r.status, r.rejection_reason, r.created_at, r.download_count, c.name AS category
       FROM resources r JOIN categories c ON c.id = r.category_id
       WHERE r.user_id = ? ORDER BY r.created_at DESC`,
      [req.session.user.id]
    );
    res.json({
      success: true,
      resources: rows.map(({ cover_path, ...resource }) => ({
        ...resource,
        coverUrl: cover_path ? `/api/resources/${resource.id}/cover` : null
      }))
    });
  } catch (error) { next(error); }
};

exports.deleteMine = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, file_path, cover_path FROM resources WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Your resource was not found." });

    await db.execute("DELETE FROM resources WHERE id = ? AND user_id = ?", [req.params.id, req.session.user.id]);
    const filePath = path.resolve(__dirname, "..", rows[0].file_path);
    if (filePath.startsWith(path.resolve(__dirname, "..", "uploads") + path.sep)) {
      fs.unlink(filePath, error => {
        if (error && error.code !== "ENOENT") console.error("Resource file cleanup failed:", error.message);
      });
    }
    if (rows[0].cover_path) {
      const coverPath = path.resolve(__dirname, "..", rows[0].cover_path);
      if (coverPath.startsWith(path.resolve(__dirname, "..", "uploads", "resource-covers") + path.sep)) {
        fs.unlink(coverPath, error => {
          if (error && error.code !== "ENOENT") console.error("Resource cover cleanup failed:", error.message);
        });
      }
    }
    res.json({ success: true, message: "Resource deleted." });
  } catch (error) { next(error); }
};

exports.download = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, user_id, file_path, original_file_name, status FROM resources WHERE id = ?",
      [req.params.id]
    );
    const resource = rows[0];
    if (!resource || resource.status === "removed" ||
        (resource.status !== "approved" && resource.user_id !== req.session.user.id && req.session.user.role !== "admin")) {
      return res.status(404).json({ success: false, message: "Resource not found." });
    }
    const absolutePath = path.resolve(__dirname, "..", resource.file_path);
    if (!absolutePath.startsWith(path.resolve(__dirname, "..", "uploads") + path.sep)) {
      return res.status(400).json({ success: false, message: "Invalid file location." });
    }
    await db.execute("UPDATE resources SET download_count = download_count + 1 WHERE id = ?", [resource.id]);
    res.download(absolutePath, resource.original_file_name);
  } catch (error) { next(error); }
};

exports.cover = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT cover_path, status, user_id FROM resources WHERE id = ?",
      [req.params.id]
    );
    const resource = rows[0];
    if (!resource || !resource.cover_path ||
        (resource.status !== "approved" &&
         String(resource.user_id) !== String(req.session.user.id) &&
         req.session.user.role !== "admin")) {
      return res.status(404).end();
    }
    const coverPath = path.resolve(__dirname, "..", resource.cover_path);
    const coverRoot = path.resolve(__dirname, "..", "uploads", "resource-covers") + path.sep;
    if (!coverPath.startsWith(coverRoot)) return res.status(404).end();
    res.sendFile(coverPath);
  } catch (error) { next(error); }
};

exports.categories = async (_req, res, next) => {
  try {
    const [rows] = await db.execute("SELECT id, name FROM categories WHERE is_active = 1 ORDER BY name");
    res.json({ success: true, categories: rows });
  } catch (error) { next(error); }
};

exports.review = async (req, res, next) => {
  try {
    const status = req.body.status;
    if (!["approved", "rejected"].includes(status)) return res.status(400).json({ success: false, message: "Invalid review status." });
    const [result] = await db.execute(
      "UPDATE resources SET status = ?, reviewed_by = ?, reviewed_at = NOW(), rejection_reason = ? WHERE id = ? AND status = 'pending'",
      [status, req.session.user.id, status === "rejected" ? String(req.body.reason || "").trim() : null, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending resource not found." });
    const [rows] = await db.execute("SELECT user_id, title FROM resources WHERE id = ?", [req.params.id]);
    await db.execute(
      "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'resource')",
      [rows[0].user_id, `Resource ${status}`, `Your resource “${rows[0].title}” was ${status}.`]
    );
    res.json({ success: true, message: `Resource ${status}.` });
  } catch (error) { next(error); }
};

exports.pending = async (_req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT r.id, r.title, r.description, r.original_file_name, r.created_at, u.full_name AS uploader, c.name AS category
       FROM resources r JOIN users u ON u.id = r.user_id JOIN categories c ON c.id = r.category_id
       WHERE r.status = 'pending' ORDER BY r.created_at ASC`
    );
    res.json({ success: true, resources: rows });
  } catch (error) { next(error); }
};