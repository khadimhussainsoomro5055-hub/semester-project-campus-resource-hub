const router = require("express").Router();
const resources = require("../controllers/resourceController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { uploadResource } = require("../middleware/upload");

router.get("/categories", requireAuth, resources.categories);
router.get("/", requireAuth, resources.listApproved);
router.get("/mine", requireAuth, resources.myUploads);
router.delete("/mine/:id", requireAuth, resources.deleteMine);
router.post("/", requireAuth, uploadResource.single("resourceFile"), resources.create);
router.get("/:id/download", requireAuth, resources.download);
router.get("/admin/pending", requireAdmin, resources.pending);
router.patch("/admin/:id/review", requireAdmin, resources.review);

module.exports = router;