const router = require("express").Router();
const books = require("../controllers/bookController");
const { requireAuth } = require("../middleware/auth");

router.get("/", requireAuth, books.list);
router.post("/", requireAuth, books.create);
router.get("/requests/mine", requireAuth, books.myRequests);
router.patch("/requests/:id/return", requireAuth, books.returnBook);
router.patch("/requests/:id/cancel", requireAuth, books.cancelRequest);
router.get("/:id", requireAuth, books.getOne);
router.post("/:id/requests", requireAuth, books.requestBook);
router.patch("/requests/:id/respond", requireAuth, books.respond);

module.exports = router;