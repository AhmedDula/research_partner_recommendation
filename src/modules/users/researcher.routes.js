const express = require("express");
const validate = require("../../middlewares/validationMiddleware");
const { protect, restrictTo } = require("../../middlewares/authMiddleware");
const schemas = require("./researcher.validation");
const controller = require("./researcher.controller");
const { uploadAvatar, uploadCv } = require("../../middlewares/upload.middleware");

const router = express.Router();

// Own profile and publications: researcher only
router.post("/profile", protect, restrictTo("researcher"), validate(schemas.createProfile), controller.createProfile);
router.get("/me", protect, restrictTo("researcher"), controller.getMine);
router.patch("/me", protect, restrictTo("researcher"), validate(schemas.updateProfile), controller.updateMine);
router.get("/me/publications", protect, restrictTo("researcher"), controller.myPublications);
router.post("/me/publications/sync", protect, restrictTo("researcher"), controller.syncPublications);
router.post("/me/avatar", protect, restrictTo("researcher"), uploadAvatar.single("avatar"), controller.uploadAvatar);
router.post("/me/cv", protect, restrictTo("researcher"), uploadCv.single("cv"), controller.uploadCv);

// Public profile by id (keep after /me routes)
router.get("/:id", controller.getById);

module.exports = router;