const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const announcements = require("../controllers/announcementController");

router.get("/", requireAuth, announcements.list);

module.exports = router;
