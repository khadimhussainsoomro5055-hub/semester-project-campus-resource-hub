function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    if (req.accepts("html")) return res.redirect("/login.html");
    return res.status(401).json({ success: false, message: "Please sign in first." });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session?.user) {
    if (req.accepts("html")) return res.redirect("/login.html");
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (req.session.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Administrator access required." });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };