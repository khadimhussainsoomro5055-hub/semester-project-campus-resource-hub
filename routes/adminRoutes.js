const router = require("express").Router();
const { requireAdmin } = require("../middleware/auth");
const admin = require("../controllers/adminController");

router.use(requireAdmin);
router.get("/overview", admin.overview);
router.post("/announcements", admin.createAnnouncement);
router.get("/:section", admin.list);
router.patch("/:section/:id", admin.update);

module.exports = router;
