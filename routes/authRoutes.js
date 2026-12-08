const router = require("express").Router();
const { body } = require("express-validator");
const rateLimit = require("express-rate-limit");
const auth = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");

router.post("/signup-otp", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification emails requested. Try again later." }
}), [
  body("email").trim().isEmail()
], auth.sendSignupOtp);
router.post("/verify-signup-otp", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification attempts. Try again later." }
}), [
  body("email").trim().isEmail(),
  body("otp").isLength({ min: 6, max: 6 }).isNumeric()
], auth.verifySignupOtp);
router.post("/register", [
  body("fullname").trim().isLength({ min: 2, max: 120 }),
  body("email").trim().isEmail(),
  body("password").isLength({ min: 8, max: 72 })
], auth.register);
router.post("/login", [
  body("email").trim().isEmail(),
  body("password").isString().notEmpty()
], auth.login);
router.post("/logout", requireAuth, auth.logout);
router.get("/me", requireAuth, auth.me);
router.post("/forgot-password", auth.forgotPassword);
router.post("/reset-password", auth.resetPassword);

module.exports = router;