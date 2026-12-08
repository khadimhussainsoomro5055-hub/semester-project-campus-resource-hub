const db = require("../config/database");

exports.list = async (_req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, title, message, created_at FROM announcements WHERE is_active = 1 ORDER BY created_at DESC LIMIT 10"
    );
    res.json({ success: true, announcements: rows });
  } catch (error) { next(error); }
};
