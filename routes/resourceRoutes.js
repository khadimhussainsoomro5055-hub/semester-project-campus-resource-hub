const router = require("express").Router();
const resources = require("../controllers/resourceController");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { uploadResource } = require("../middleware/upload");

router.get("/categories", requireAuth, resources.categories);
router.get("/", requireAuth, resources.listApproved);
router.get("/mine", requireAuth, resources.myUploads);
router.delete("/mine/:id", requireAuth, resources.deleteMine);
router.post("/", requireAuth, uploadResource.fields([
  { name: "resourceFile", maxCount: 1 },
  { name: "coverImage", maxCount: 1 }
]), resources.create);
router.get("/:id/cover", requireAuth, resources.cover);
router.get("/:id/download", requireAuth, resources.download);
router.get("/admin/pending", requireAdmin, resources.pending);
router.patch("/admin/:id/review", requireAdmin, resources.review);

module.exports = router;