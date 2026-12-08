const db = require("../config/database");

exports.overview = async (_req, res, next) => {
  try {
    const [[students]] = await db.execute("SELECT COUNT(*) AS count FROM users WHERE role = 'student'");
    const [[resources]] = await db.execute("SELECT COUNT(*) AS count FROM resources");
    const [[pending]] = await db.execute("SELECT COUNT(*) AS count FROM resources WHERE status = 'pending'");
    const [[reports]] = await db.execute("SELECT COUNT(*) AS count FROM reports WHERE status = 'open'");
    res.json({
      success: true,
      stats: {
        students: students.count,
        resources: resources.count,
        pendingResources: pending.count,
        openReports: reports.count
      }
    });
  } catch (error) { next(error); }
};

exports.list = async (req, res, next) => {
  const section = req.params.section;
  const queries = {
    resources: `SELECT r.id, r.title, u.full_name AS uploader, c.name AS category, r.status, r.created_at
                FROM resources r JOIN users u ON u.id = r.user_id JOIN categories c ON c.id = r.category_id
                ORDER BY r.created_at DESC`,
    students: `SELECT id, full_name AS name, email, department, semester, status, created_at
               FROM users WHERE role = 'student' ORDER BY created_at DESC`,
    books: `SELECT b.id, b.title, b.author, u.full_name AS owner,
                   CASE WHEN b.status = 'removed' THEN 'removed' ELSE b.availability END AS status,
                   b.created_at
            FROM book_listings b JOIN users u ON u.id = b.user_id ORDER BY b.created_at DESC`,
    requests: `SELECT br.id, b.title AS bookTitle, borrower.email AS requesterEmail, br.status, br.created_at
               FROM book_requests br JOIN book_listings b ON b.id = br.book_id
               JOIN users borrower ON borrower.id = br.borrower_id ORDER BY br.created_at DESC`,
    reports: `SELECT r.id, COALESCE(resources.title, books.title, 'Deleted item') AS title,
                     r.content_type AS contentType, r.reason, reporter.full_name AS reporter,
                     r.status, r.created_at
              FROM reports r JOIN users reporter ON reporter.id = r.reporter_id
              LEFT JOIN resources ON resources.id = r.resource_id
              LEFT JOIN book_listings books ON books.id = r.book_id
              ORDER BY r.created_at DESC`,
    support: `SELECT s.id, s.subject, u.full_name AS sender, u.email AS senderEmail,
                     s.message, s.status, s.created_at
              FROM support_messages s JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC`,
    passwordResets: `SELECT p.id, u.email, p.created_at AS date,
                            CASE WHEN p.used_at IS NOT NULL THEN 'used'
                                 WHEN p.expires_at <= NOW() THEN 'expired'
                                 ELSE 'pending' END AS status
                     FROM password_resets p JOIN users u ON u.id = p.user_id
                     ORDER BY p.created_at DESC`,
    announcements: `SELECT id, title, message,
                            CASE WHEN is_active = 1 THEN 'active' ELSE 'inactive' END AS status,
                            created_at
                     FROM announcements ORDER BY created_at DESC`
  };
  if (!queries[section]) return res.status(404).json({ success: false, message: "Admin section not found." });

  try {
    const [rows] = await db.execute(queries[section]);
    res.json({ success: true, records: rows });
  } catch (error) { next(error); }
};

exports.update = async (req, res, next) => {
  const { section, id } = req.params;
  const action = String(req.body.action || "");
  try {
    if (section === "resources" && ["approve", "reject"].includes(action)) {
      const status = action === "approve" ? "approved" : "rejected";
      const [result] = await db.execute(
        `UPDATE resources SET status = ?, reviewed_by = ?, reviewed_at = NOW()
         WHERE id = ? AND status = 'pending'`,
        [status, req.session.user.id, id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending resource not found." });
      const [rows] = await db.execute("SELECT user_id, title FROM resources WHERE id = ?", [id]);
      await db.execute(
        "INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'resource')",
        [rows[0].user_id, `Resource ${status}`, `Your resource “${rows[0].title}” was ${status}.`]
      );
    } else if (section === "resources" && action === "delete") {
      const [result] = await db.execute(
        "UPDATE resources SET status = 'removed', rejection_reason = 'Removed by administrator' WHERE id = ? AND status <> 'removed'",
        [id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Resource not found." });
    } else if (section === "books" && action === "delete") {
      const [result] = await db.execute(
        "UPDATE book_listings SET status = 'removed', availability = 'unavailable' WHERE id = ? AND status = 'active'",
        [id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Book listing not found." });
    } else if (section === "reports" && ["resolve", "dismiss"].includes(action)) {
      const status = action === "resolve" ? "reviewed" : "dismissed";
      const [result] = await db.execute(
        "UPDATE reports SET status = ?, reviewed_by = ? WHERE id = ? AND status = 'open'",
        [status, req.session.user.id, id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Open report not found." });
    } else if (section === "support" && action === "resolve") {
      const [result] = await db.execute(
        "UPDATE support_messages SET status = 'resolved' WHERE id = ? AND status = 'pending'",
        [id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Pending support message not found." });
    } else if (section === "announcements" && action === "delete") {
      const [result] = await db.execute(
        "UPDATE announcements SET is_active = 0 WHERE id = ? AND is_active = 1",
        [id]
      );
      if (!result.affectedRows) return res.status(404).json({ success: false, message: "Active announcement not found." });
    } else {
      return res.status(400).json({ success: false, message: "This action is not available." });
    }

    res.json({ success: true, message: "Record updated." });
  } catch (error) { next(error); }
};

exports.createAnnouncement = async (req, res, next) => {
  const title = String(req.body.title || "").trim();
  const message = String(req.body.message || "").trim();
  if (!title || title.length > 180 || !message || message.length > 1000) {
    return res.status(400).json({ success: false, message: "Enter a title and announcement under 1000 characters." });
  }
  try {
    const [result] = await db.execute(
      "INSERT INTO announcements (title, message, created_by) VALUES (?, ?, ?)",
      [title, message, req.session.user.id]
    );
    res.status(201).json({ success: true, id: result.insertId, message: "Announcement published." });
  } catch (error) { next(error); }
};
