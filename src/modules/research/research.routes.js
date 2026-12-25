const express = require("express");
const { uploadCsv } = require("../../utils/fileUpload");
const validate = require("../../middlewares/validationMiddleware");
const { protect, restrictTo } = require("../../middlewares/authMiddleware");
const schemas = require("./research.validation");
const controller = require("./research.controller");

const router = express.Router();

// Own research management: researcher only, drafts included
router.post("/mine", protect, restrictTo("researcher"), validate(schemas.createDraft), controller.createDraft);
router.get("/mine", protect, restrictTo("researcher"), controller.listMine);
router.get("/mine/:id", protect, restrictTo("researcher"), controller.getMineById);
router.patch("/mine/:id", protect, restrictTo("researcher"), validate(schemas.updateDraft), controller.updateDraft);
router.post("/mine/:id/publish", protect, restrictTo("researcher"), validate(schemas.publishResearch), controller.publish);
router.delete("/mine/:id", protect, restrictTo("researcher"), controller.removeMine);

// Add research methods: researcher only, linked to their profile
router.post("/import", protect, restrictTo("researcher"), uploadCsv.single("file"), controller.importCsv);
router.post("/", protect, restrictTo("researcher"), controller.createManual);
router.post("/import-openalex", protect, restrictTo("researcher"), controller.importOpenAlex);

// Public: published research only (keep after /mine routes)
router.get("/", controller.list);
router.get("/:id", controller.getById);

module.exports = router;
