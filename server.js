require("dotenv").config();

const express = require("express");
const path = require("path");
const fs = require("fs");
const helmet = require("helmet");
const morgan = require("morgan");
const session = require("express-session");
const rateLimit = require("express-rate-limit");
const db = require("./config/database");
const sessionStore = require("./config/sessionStore");
const { requireAuth, requireAdmin } = require("./middleware/auth");

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be configured in production.");
}

const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const PUBLIC_PAGES = new Set(["landing-page.html", "login.html", "register.html", "reset-password.html"]);
const ADMIN_PAGES = new Set(["admin.html"]);
const PROTECTED_PAGES = new Set([
  "index.html", "browse-resources.html", "upload-resource.html", "my-uploads.html",
  "physical-books.html", "book-details.html", "my-requests.html", "report-resource.html",
  "settings.html", "help.html"
]);

fs.mkdirSync(path.join(ROOT, "uploads", "resources"), { recursive: true });
fs.mkdirSync(path.join(ROOT, "uploads", "book-covers"), { recursive: true });

app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: false }));
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
// Reject cross-origin state-changing API requests. Same-origin fetch requests remain valid.
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.get("origin");
    if (origin) {
      try {
        if (new URL(origin).origin !== `${req.protocol}://${req.get("host")}`) {
          return res.status(403).json({ success: false, message: "Cross-origin request rejected." });
        }
      } catch {
        return res.status(403).json({ success: false, message: "Invalid request origin." });
      }
    }
  }
  next();
});

app.use(session({
  name: process.env.SESSION_NAME || "crh.sid",
  secret: process.env.SESSION_SECRET || "development-only-change-this-session-secret",
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000
  }
}));

app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false }));
app.use("/api/auth/forgot-password", rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false }));\napp.use("/api/auth/send-registration-otp", rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/resources", require("./routes/resourceRoutes"));
app.use("/api/books", require("./routes/bookRoutes"));
app.use("/api/system", require("./routes/systemRoutes"));

app.get("/", (_req, res) => res.redirect("/landing-page.html"));

// Only serve the three asset folders. Never expose server code, .env, database scripts or uploads.
app.use("/css", express.static(path.join(ROOT, "css")));
app.use("/js", express.static(path.join(ROOT, "js")));
app.use("/images", express.static(path.join(ROOT, "images")));

app.get("/:page.html", (req, res, next) => {
  const page = `${req.params.page}.html`;
  const file = path.join(ROOT, page);
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.status(404).send("Page not found");
  res.setHeader("Cache-Control", "no-store");
  if (PUBLIC_PAGES.has(page)) return res.sendFile(file);
  if (ADMIN_PAGES.has(page)) return requireAdmin(req, res, () => res.sendFile(file));
  if (PROTECTED_PAGES.has(page)) return requireAuth(req, res, () => res.sendFile(file));
  return res.status(404).send("Page not found");
});

app.get("/api/health", async (_req, res, next) => {
  try {
    await db.query("SELECT 1");
    res.json({ success: true, message: "Server and MySQL are connected." });
  } catch (error) { next(error); }
});

app.use((err, req, res, _next) => {
  console.error(err);
  if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ success: false, message: "File is larger than the configured upload limit." });
  if (err.name === "MulterError" || err.message?.startsWith("Only ")) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(500).json({ success: false, message: "An unexpected server error occurred." });
});

app.listen(PORT, async () => {
  try {
    await db.query("SELECT 1");
    console.log(`Campus Resource Hub running at http://localhost:${PORT}`);
    console.log("MySQL connection successful.");
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    console.error("Check XAMPP, database/schema.sql and your .env settings.");
  }
});

module.exports = app;