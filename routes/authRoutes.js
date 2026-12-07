const router = require("express").Router();
const { body } = require("express-validator");
const auth = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");

router.post("/send-registration-otp", auth.sendRegistrationOtp);\nrouter.post("/register", [
  body("fullname").trim().isLength({ min: 2, max: 120 }),
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 8, max: 72 })
], auth.register);
router.post("/login", [
  body("email").isEmail().normalizeEmail(),
  body("password").isString().notEmpty()
], auth.login);
router.post("/logout", requireAuth, auth.logout);
router.get("/me", requireAuth, auth.me);
router.post("/forgot-password", auth.forgotPassword);
router.post("/reset-password", auth.resetPassword);
router.post("/change-password", requireAuth, auth.changePassword);

module.exports = router;