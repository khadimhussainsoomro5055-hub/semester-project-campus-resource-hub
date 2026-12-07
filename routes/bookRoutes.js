const router = require("express").Router();
const books = require("../controllers/bookController");
const { requireAuth } = require("../middleware/auth");

router.get("/", requireAuth, books.list);
router.post("/", requireAuth, books.create);
router.get("/requests/mine", requireAuth, books.myRequests);
router.post("/:id/requests", requireAuth, books.requestBook);
router.patch("/requests/:id/respond", requireAuth, books.respond);
router.patch("/requests/:id/cancel", requireAuth, books.cancel);
router.patch("/requests/:id/returned", requireAuth, books.markReturned);

module.exports = router;