const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { uploadProfilePhoto } = require("../middleware/uploadProfilePhoto");
const user = require("../controllers/userController");

router.use(requireAuth);
router.get("/profile", user.profile);
router.put("/profile", user.updateProfile);
router.get("/profile-photo", user.getProfilePhoto);
router.post("/profile-photo", uploadProfilePhoto.single("photo"), user.uploadProfilePhoto);
router.post("/password", user.changePassword);
router.get("/preferences", user.getPreferences);
router.put("/preferences", user.updatePreferences);
router.get("/notifications", user.listNotifications);
router.patch("/notifications/:id/read", user.readNotification);
router.get("/bookmarks", user.bookmarks);
router.put("/bookmarks/:id", user.setBookmark);
router.delete("/bookmarks/:id", user.setBookmark);
router.get("/reports", user.myReports);
router.post("/reports", user.createReport);
router.post("/support-messages", user.createSupportMessage);

module.exports = router;
