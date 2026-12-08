const bcrypt = require("bcrypt");
const fs = require("fs");
const path = require("path");
const db = require("../config/database");

exports.profile = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT u.id, u.full_name, u.email, u.department, u.program, u.semester, u.phone, u.role,
              u.profile_photo, COALESCE(p.campus, '') AS campus, COALESCE(p.bio, '') AS bio
       FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?`,
      [req.session.user.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Account not found." });
    const user = rows[0];
    res.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        department: user.department,
        program: user.program,
        semester: user.semester,
        phone: user.phone,
        role: user.role,
        profilePhoto: user.profile_photo,
        campus: user.campus,
        bio: user.bio
      }
    });
  } catch (error) { next(error); }
};

exports.updateProfile = async (req, res, next) => {
  const fullName = String(req.body.fullName || "").trim();
  const semester = String(req.body.semester || "").trim();
  const phone = String(req.body.phone || "").trim();
  const campus = String(req.body.campus || "").trim();
  const bio = String(req.body.bio || "").trim();
  if (fullName.length < 2 || fullName.length > 120 || bio.length > 1000) {
    return res.status(400).json({ success: false, message: "Enter a valid name and a bio under 1000 characters." });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.execute(
      "UPDATE users SET full_name = ?, semester = ?, phone = ? WHERE id = ?",
      [fullName, semester || null, phone || null, req.session.user.id]
    );
    await connection.execute(
      `INSERT INTO user_profiles (user_id, campus, bio) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE campus = VALUES(campus), bio = VALUES(bio)`,
      [req.session.user.id, campus || null, bio || null]
    );
    await connection.commit();
    req.session.user.fullName = fullName;
    res.json({ success: true, message: "Profile updated successfully." });
  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    if (newPassword.length < 8 || newPassword.length > 72) {
      return res.status(400).json({ success: false, message: "New password must be between 8 and 72 characters." });
    }

    const [rows] = await db.execute("SELECT password_hash FROM users WHERE id = ?", [req.session.user.id]);
    if (!rows.length || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      return res.status(400).json({ success: false, message: "Your current password is incorrect." });
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, req.session.user.id]);
    res.json({ success: true, message: "Password updated successfully." });
  } catch (error) { next(error); }
};

exports.uploadProfilePhoto = async (req, res, next) => {
  if (!req.file) return res.status(400).json({ success: false, message: "Select a profile photo." });
  try {
    const [rows] = await db.execute("SELECT profile_photo FROM users WHERE id = ?", [req.session.user.id]);
    await db.execute("UPDATE users SET profile_photo = ? WHERE id = ?", [req.file.filename, req.session.user.id]);
    if (rows[0]?.profile_photo) {
      const oldPath = path.resolve(__dirname, "..", "uploads", "profile-photos", rows[0].profile_photo);
      if (oldPath.startsWith(path.resolve(__dirname, "..", "uploads", "profile-photos") + path.sep)) {
        fs.unlink(oldPath, error => {
          if (error && error.code !== "ENOENT") console.error("Profile photo cleanup failed:", error.message);
        });
      }
    }
    res.json({ success: true, photoUrl: "/api/users/profile-photo" });
  } catch (error) {
    fs.unlink(req.file.path, cleanupError => {
      if (cleanupError && cleanupError.code !== "ENOENT") {
        console.error("Failed to remove incomplete profile photo upload:", cleanupError.message);
      }
    });
    next(error);
  }
};

exports.getProfilePhoto = async (req, res, next) => {
  try {
    const [rows] = await db.execute("SELECT profile_photo FROM users WHERE id = ?", [req.session.user.id]);
    if (!rows[0]?.profile_photo) return res.status(404).end();
    const photoPath = path.resolve(__dirname, "..", "uploads", "profile-photos", rows[0].profile_photo);
    if (!photoPath.startsWith(path.resolve(__dirname, "..", "uploads", "profile-photos") + path.sep)) {
      return res.status(404).end();
    }
    res.sendFile(photoPath);
  } catch (error) { next(error); }
};

exports.getPreferences = async (req, res, next) => {
  try {
    await db.execute(
      `INSERT IGNORE INTO user_settings (user_id, notification_preferences, privacy_preferences)
       VALUES (?, ?, ?)`,
      [req.session.user.id, JSON.stringify([true, true, true, false, true]), JSON.stringify([true, false])]
    );
    const [rows] = await db.execute(
      "SELECT notification_preferences, privacy_preferences FROM user_settings WHERE user_id = ?",
      [req.session.user.id]
    );
    const settings = rows[0] || {};
    const parse = value => {
      if (Array.isArray(value)) return value;
      if (typeof value !== "string") return [];
      return JSON.parse(value);
    };
    res.json({
      success: true,
      preferences: {
        notifications: parse(settings.notification_preferences),
        privacy: parse(settings.privacy_preferences)
      }
    });
  } catch (error) { next(error); }
};

exports.updatePreferences = async (req, res, next) => {
  const notifications = req.body.notifications;
  const privacy = req.body.privacy;
  if (!Array.isArray(notifications) || !Array.isArray(privacy) ||
      notifications.length > 20 || privacy.length > 20 ||
      !notifications.every(value => typeof value === "boolean") ||
      !privacy.every(value => typeof value === "boolean")) {
    return res.status(400).json({ success: false, message: "Invalid notification or privacy preferences." });
  }
  try {
    await db.execute(
      `INSERT INTO user_settings (user_id, notification_preferences, privacy_preferences)
       VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE
       notification_preferences = VALUES(notification_preferences),
       privacy_preferences = VALUES(privacy_preferences)`,
      [req.session.user.id, JSON.stringify(notifications), JSON.stringify(privacy)]
    );
    res.json({ success: true, message: "Preferences saved." });
  } catch (error) { next(error); }
};

exports.listNotifications = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT id, title, message, type, is_read, created_at
       FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
      [req.session.user.id]
    );
    res.json({ success: true, notifications: rows });
  } catch (error) { next(error); }
};

exports.readNotification = async (req, res, next) => {
  try {
    const [result] = await db.execute(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      [req.params.id, req.session.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Notification not found." });
    res.json({ success: true });
  } catch (error) { next(error); }
};

exports.bookmarks = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT resource_id FROM bookmarks WHERE user_id = ?",
      [req.session.user.id]
    );
    res.json({ success: true, bookmarks: rows.map(row => row.resource_id) });
  } catch (error) { next(error); }
};

exports.setBookmark = async (req, res, next) => {
  try {
    const resourceId = Number(req.params.id);
    if (!Number.isSafeInteger(resourceId) || resourceId <= 0) {
      return res.status(400).json({ success: false, message: "Invalid resource." });
    }
    if (req.method === "PUT") {
      const [resources] = await db.execute(
        "SELECT id FROM resources WHERE id = ? AND status = 'approved'",
        [resourceId]
      );
      if (!resources.length) return res.status(404).json({ success: false, message: "Resource not found." });
      await db.execute(
        "INSERT IGNORE INTO bookmarks (user_id, resource_id) VALUES (?, ?)",
        [req.session.user.id, resourceId]
      );
    } else {
      await db.execute(
        "DELETE FROM bookmarks WHERE user_id = ? AND resource_id = ?",
        [req.session.user.id, resourceId]
      );
    }
    res.json({ success: true });
  } catch (error) { next(error); }
};

exports.createReport = async (req, res, next) => {
  try {
    const allowedTypes = new Map([
      ["Academic Resource", "resource"],
      ["resource", "resource"],
      ["Physical Book Listing", "book"],
      ["book", "book"]
    ]);
    const contentType = allowedTypes.get(String(req.body.contentType || ""));
    if (!contentType) return res.status(400).json({ success: false, message: "Select a valid content type." });
    const title = String(req.body.title || "").trim();
    const reason = String(req.body.reason || "").trim();
    const details = String(req.body.details || "").trim();
    const rawId = String(req.body.itemId || "").trim();
    if (!title || !reason || details.length > 2000) {
      return res.status(400).json({ success: false, message: "Enter a title, reason, and details under 2000 characters." });
    }

    const table = contentType === "book" ? "book_listings" : "resources";
    let itemId = /^\d+$/.test(rawId) ? Number(rawId) : null;
    let rows;
    if (itemId) {
      [rows] = await db.execute(`SELECT id, title FROM ${table} WHERE id = ?`, [itemId]);
    } else {
      [rows] = await db.execute(`SELECT id, title FROM ${table} WHERE title = ? ORDER BY id DESC LIMIT 1`, [title]);
      itemId = rows[0]?.id;
    }
    if (!rows.length) return res.status(404).json({ success: false, message: "The selected item was not found." });

    await db.execute(
      `INSERT INTO reports (content_type, resource_id, book_id, reporter_id, reason, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [contentType, contentType === "resource" ? itemId : null, contentType === "book" ? itemId : null,
        req.session.user.id, reason, details]
    );
    res.status(201).json({ success: true, message: "Your report has been submitted." });
  } catch (error) { next(error); }
};

exports.myReports = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT r.id, r.content_type, r.reason, r.details, r.status, r.created_at,
              COALESCE(resources.title, books.title) AS title
       FROM reports r
       LEFT JOIN resources ON resources.id = r.resource_id
       LEFT JOIN book_listings books ON books.id = r.book_id
       WHERE r.reporter_id = ? ORDER BY r.created_at DESC`,
      [req.session.user.id]
    );
    res.json({ success: true, reports: rows });
  } catch (error) { next(error); }
};

exports.createSupportMessage = async (req, res, next) => {
  const subject = String(req.body.subject || "").trim();
  const message = String(req.body.message || "").trim();
  if (!subject || subject.length > 100 || !message || message.length > 500) {
    return res.status(400).json({ success: false, message: "Enter a subject and a message up to 500 characters." });
  }
  try {
    await db.execute(
      "INSERT INTO support_messages (user_id, subject, message) VALUES (?, ?, ?)",
      [req.session.user.id, subject, message]
    );
    res.status(201).json({ success: true, message: "Your support message has been submitted." });
  } catch (error) { next(error); }
};
