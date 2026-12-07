const db = require("../config/database");

async function requireAuth(req, res, next) {
  if (!req.session?.user) {
    if (req.originalUrl.startsWith("/api/")) {
      return res.status(401).json({ success: false, message: "Please sign in first." });
    }
    return res.redirect("/login.html");
  }

  try {
    const [rows] = await db.execute("SELECT role, status FROM users WHERE id = ?", [req.session.user.id]);
    const account = rows[0];
    if (!account || account.status !== "active") {
      return req.session.destroy(() => {
        res.clearCookie(process.env.SESSION_NAME || "crh.sid");
        if (req.originalUrl.startsWith("/api/")) {
          return res.status(403).json({ success: false, message: "Your account is inactive. Contact an administrator." });
        }
        return res.redirect("/login.html");
      });
    }
    req.session.user.role = account.role;
    next();
  } catch (error) {
    next(error);
  }
}

async function requireAdmin(req, res, next) {
  await requireAuth(req, res, async error => {
    if (error) return next(error);
    if (res.headersSent) return;
    if (req.session?.user?.role !== "admin") {
      return res.status(403).json({ success: false, message: "Administrator access required." });
    }
    next();
  });
}

module.exports = { requireAuth, requireAdmin };
