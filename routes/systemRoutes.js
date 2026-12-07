const router=require("express").Router();
const c=require("../controllers/systemController");
const {requireAuth,requireAdmin}=require("../middleware/auth");
const {uploadProfile}=require("../middleware/profileUpload");

router.get("/dashboard",requireAuth,c.dashboard);
router.get("/profile",requireAuth,c.profile);
router.get("/profile-photo",requireAuth,c.getProfilePhoto);
router.post("/profile-photo",requireAuth,uploadProfile.single("profilePhoto"),c.uploadProfilePhoto);
router.patch("/profile",requireAuth,c.updateProfile);
router.get("/preferences",requireAuth,c.getPreferences);
router.put("/preferences",requireAuth,c.savePreferences);
router.get("/notifications",requireAuth,c.notifications);
router.patch("/notifications/:id/read",requireAuth,c.markNotificationRead);
router.post("/reports",requireAuth,c.report);
router.get("/reports/mine",requireAuth,c.myReports);
router.post("/support",requireAuth,c.support);

router.get("/admin/overview",requireAdmin,c.adminOverview);
router.get("/admin/users",requireAdmin,c.adminUsers);
router.get("/admin/resources",requireAdmin,c.adminAllResources);
router.get("/admin/categories",requireAdmin,c.adminCategories);
router.post("/admin/categories",requireAdmin,c.createCategory);
router.put("/admin/categories/:id",requireAdmin,c.updateCategory);
router.delete("/admin/categories/:id",requireAdmin,c.disableCategory);
router.patch("/admin/users/:id/status",requireAdmin,c.adminUsersStatus);
router.get("/admin/reports",requireAdmin,c.adminReports);
router.get("/admin/support",requireAdmin,c.adminSupport);
router.patch("/admin/:type/:id/status",requireAdmin,c.adminUpdateStatus);
router.get("/admin/books",requireAdmin,c.adminBooks);
router.get("/admin/book-requests",requireAdmin,c.adminBookRequests);
router.delete("/admin/books/:id",requireAdmin,c.adminDeleteBook);
router.delete("/admin/resources/:id",requireAdmin,c.adminDeleteResource);

module.exports=router;
