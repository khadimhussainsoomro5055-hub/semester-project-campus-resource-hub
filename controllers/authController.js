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

exports.sendRegistrationOtp = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email || !allowedUniversityEmail(email)) {
      return res.status(400).json({ success: false, message: "Use your official Sukkur IBA email ending in @iba-suk.edu.pk." });
    }
    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length) return res.status(409).json({ success: false, message: "An account with this email already exists." });

    const [recent] = await db.execute(
      "SELECT created_at FROM registration_otps WHERE email = ? ORDER BY id DESC LIMIT 1", [email]
    );
    if (recent.length && Date.now() - new Date(recent[0].created_at).getTime() < 60 * 1000) {
      return res.status(429).json({ success: false, message: "Please wait 60 seconds before requesting another OTP." });
    }

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return res.status(503).json({ success: false, message: "Email service is not configured. Ask the administrator to configure Gmail SMTP." });

    await db.execute("UPDATE registration_otps SET used_at = NOW() WHERE email = ? AND used_at IS NULL", [email]);
    const otp = String(crypto.randomInt(100000, 1000000));
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
    await db.execute(
      "INSERT INTO registration_otps (email, otp_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))",
      [email, otpHash]
    );
    await sendMail({
      to: email,
      subject: "Your Campus Resource Hub verification code",
      text: `Your verification code is ${otp}. It expires in 10 minutes. Do not share this code with anyone.`,
      html: `<p>Your Campus Resource Hub verification code is:</p><h2 style="letter-spacing:4px">${otp}</h2><p>This code expires in 10 minutes. Do not share it with anyone.</p>`
    });
    res.json({ success: true, message: "OTP sent. Check your university email inbox and spam folder." });
  } catch (error) { next(error); }
};

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, errors: errors.array() });

    const { fullname, email, password, otp } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    if (!allowedUniversityEmail(normalizedEmail)) {
      return res.status(400).json({ success: false, message: "Please use your official Sukkur IBA email address." });
    }

    if (!/^\d{6}$/.test(String(otp || ""))) return res.status(400).json({ success: false, message: "Enter the 6-digit email OTP." });
    const otpHash = crypto.createHash("sha256").update(String(otp)).digest("hex");
    const [otpRows] = await db.execute(
      "SELECT id FROM registration_otps WHERE email = ? AND otp_hash = ? AND used_at IS NULL AND expires_at > NOW() ORDER BY id DESC LIMIT 1",
      [normalizedEmail, otpHash]
    );
    if (!otpRows.length) return res.status(400).json({ success: false, message: "OTP is invalid or expired. Request a new code." });

    const [existing] = await db.execute("SELECT id FROM users WHERE email = ?", [normalizedEmail]);
    if (existing.length) return res.status(409).json({ success: false, message: "An account with this email already exists." });

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, password_hash, department, program, semester, phone, role, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'active')",
      [fullname.trim(), normalizedEmail, passwordHash, req.body.department || null, req.body.program || null, req.body.semester || null, req.body.phone || null]
    );

    await db.execute("UPDATE registration_otps SET used_at = NOW() WHERE id = ?", [otpRows[0].id]);
    await new Promise((resolve, reject) => req.session.regenerate(err => err ? reject(err) : resolve()));
    req.session.user = { id: result.insertId, fullName: fullname.trim(), email: normalizedEmail, role: "student" };
    await new Promise((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));

    sendMail({
      to: normalizedEmail,
      subject: "Welcome to Campus Resource Hub",
      text: `Hello ${fullname.trim()}, your Campus Resource Hub account has been created successfully.`,
      html: `<p>Hello ${escapeHtml(fullname.trim())},</p><p>Your Campus Resource Hub account has been created successfully.</p>`
    }).catch(err => console.error("Welcome email failed:", err.message));

    res.status(201).json({ success: true, message: "Account created successfully.", redirect: "/index.html" });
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
  let connection;
  try {
    connection = await db.getConnection();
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
  } finally { if (connection) connection.release(); }
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
exports.changePassword = async (req,res,next)=>{
  try{
    const {currentPassword,newPassword}=req.body;
    if(!currentPassword||!newPassword||newPassword.length<8) return res.status(400).json({success:false,message:"Enter your current password and a new password of at least eight characters."});
    const [rows]=await db.execute("SELECT password_hash FROM users WHERE id=?",[req.session.user.id]);
    if(!rows.length||!(await bcrypt.compare(currentPassword,rows[0].password_hash))) return res.status(400).json({success:false,message:"Current password is incorrect."});
    const hash=await bcrypt.hash(newPassword,12);
    await db.execute("UPDATE users SET password_hash=? WHERE id=?",[hash,req.session.user.id]);
    res.json({success:true,message:"Password changed successfully."});
  }catch(e){next(e);}
};
