const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { validationResult } = require("express-validator");
const db = require("../config/database");
const { sendMail } = require("../config/mailer");

function allowedUniversityEmail(email) {
  const domains = (process.env.IBA_EMAIL_DOMAINS || "iba-suk.edu.pk")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const domain = String(email).toLowerCase().split("@")[1];
  return domains.includes(domain);
}

function signupOtpHash(email, otp) {
  const secret = process.env.SESSION_SECRET || "development-only-change-this-session-secret";
  return crypto.createHmac("sha256", secret).update(`${email}:${otp}`).digest("hex");
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save(error => error ? reject(error) : resolve());
  });
}

exports.sendSignupOtp = async (req, res, next) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    if (!allowedUniversityEmail(email)) {
      return res.status(400).json({ success: false, message: "Please use your official Sukkur IBA email address." });
    }

    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    req.session.signupOtp = {
      email,
      hash: signupOtpHash(email, otp),
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
      verified: false
    };
    await saveSession(req);

    try {
      await sendMail({
        to: email,
        subject: "Your Campus Resource Hub verification code",
        text: `Your email verification code is ${otp}. It expires in 10 minutes.`,
        html: `<p>Your Campus Resource Hub email verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:6px">${otp}</p><p>This code expires in 10 minutes.</p>`
      });
    } catch (error) {
      req.session.signupOtp = null;
      await saveSession(req);
      console.error("Signup OTP email failed:", error.message);
      return res.status(503).json({
        success: false,
        message: "Unable to send the verification email. Check SMTP settings and try again."
      });
    }

    res.json({ success: true, message: "A verification code has been sent to your email." });
  } catch (error) { next(error); }
};

exports.verifySignupOtp = async (req, res, next) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const otp = String(req.body.otp || "").trim();
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });
    const challenge = req.session.signupOtp;
    if (!challenge || challenge.email !== email) {
      return res.status(400).json({ success: false, message: "Request a verification code for this email first." });
    }
    if (challenge.expiresAt <= Date.now()) {
      req.session.signupOtp = null;
      await saveSession(req);
      return res.status(410).json({ success: false, message: "This verification code has expired. Request a new one." });
    }
    if (challenge.verified) {
      return res.json({ success: true, message: "Email address verified." });
    }
    if (!/^\d{6}$/.test(otp) || !crypto.timingSafeEqual(
      Buffer.from(challenge.hash, "hex"),
      Buffer.from(signupOtpHash(email, otp), "hex")
    )) {
      challenge.attempts += 1;
      if (challenge.attempts >= 5) {
        req.session.signupOtp = null;
        await saveSession(req);
        return res.status(429).json({ success: false, message: "Too many incorrect attempts. Request a new code." });
      }
      await saveSession(req);
      return res.status(400).json({ success: false, message: "The verification code is incorrect." });
    }

    challenge.verified = true;
    await saveSession(req);
    res.json({ success: true, message: "Email address verified." });
  } catch (error) { next(error); }
};

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const { fullname, email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!allowedUniversityEmail(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Please use your official Sukkur IBA email address." });
    }
    const challenge = req.session.signupOtp;
    if (!challenge || challenge.email !== normalizedEmail || !challenge.verified || challenge.expiresAt <= Date.now()) {
      return res.status(403).json({ success: false, message: "Verify your email address before creating an account." });
    }

    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
    if (existing.length) return res.status(409).json({ success: false, message: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash, department, program, semester, phone, role, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'active')",
      [fullname.trim(), normalizedEmail, passwordHash, req.body.department || null, req.body.program || null, req.body.semester || null, req.body.phone || null]
    );

    req.session.signupOtp = null;
    await saveSession(req);

    sendMail({
      to: normalizedEmail,
      subject: "Welcome to Campus Resource Hub",
      text: `Hello ${fullname.trim()}, your Campus Resource Hub account has been created successfully.`,
      html: `<p>Hello ${escapeHtml(fullname.trim())},</p><p>Your Campus Resource Hub account has been created successfully.</p>`
    }).catch(err => console.error("Welcome email failed:", err.message));

    res.status(201).json({ success: true, message: "Account created successfully. Please sign in.", redirect: "/login.html" });
  } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const email = req.body.email.trim().toLowerCase();
    const [rows] = await db.execute(
      "SELECT id, full_name, email, password_hash, role, status FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    const user = rows[0];
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    if (user.status !== "active") return res.status(403).json({ success: false, message: "Your account is not active. Contact an administrator." });

    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.user = { id: user.id, fullName: user.full_name, email: user.email, role: user.role };
      req.session.save(saveError => {
        if (saveError) return next(saveError);
        res.json({ success: true, message: "Login successful.", redirect: user.role === "admin" ? "/admin.html" : "/index.html" });
      });
    });
  } catch (error) { next(error); }
};

exports.logout = (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie(process.env.SESSION_NAME || "crh.sid");
    res.json({ success: true, message: "Logged out successfully.", redirect: "/landing-page.html" });
  });
};

exports.me = (req, res) => res.json({ success: true, user: req.session.user });

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email || !allowedUniversityEmail(email)) {
      return res.status(400).json({ success: false, message: "Enter a valid official university email." });
    }
    const [users] = await db.execute("SELECT id, full_name FROM users WHERE email = ? AND status = 'active'", [email]);
    // Always return a generic response so the endpoint does not disclose account existence.
    if (users.length) {
      const token = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      const expires = new Date(Date.now() + 30 * 60 * 1000);
      await db.execute("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)", [users[0].id, tokenHash, expires]);
      const resetUrl = `${process.env.APP_URL || "http://localhost:3000"}/reset-password.html?token=${token}`;
      await sendMail({
        to: email,
        subject: "Reset your Campus Resource Hub password",
        text: `Use this link within 30 minutes to reset your password: ${resetUrl}`,
        html: `<p>Hello ${escapeHtml(users[0].full_name)},</p><p><a href="${resetUrl}">Reset your password</a>. This link expires in 30 minutes.</p>`
      });
    }
    res.json({ success: true, message: "If an active account exists, a password reset link has been emailed." });
  } catch (error) { next(error); }
};

exports.resetPassword = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must be at least 8 characters." });
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT id, user_id FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE",
      [tokenHash]
    );
    if (!rows.length) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: "This reset link is invalid or has expired." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await connection.execute("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, rows[0].user_id]);
    await connection.execute("UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL", [rows[0].user_id]);
    await connection.commit();
    res.json({ success: true, message: "Password reset successfully. You can now sign in.", redirect: "/login.html" });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally { connection.release(); }
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}