const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { csvUpload } = require("../middleware/upload");
const ctrl = require("../controllers/academicRecordController");

const router = express.Router();
router.use(protect);

router.get("/template", authorize("admin", "faculty"), ctrl.downloadTemplate);
router.post("/upload/preview", authorize("admin", "faculty"), csvUpload.single("file"), ctrl.previewUpload);
router.post("/upload/commit", authorize("admin", "faculty"), ctrl.commitUpload);
router.get("/student/:studentId", authorize("admin", "faculty", "student"), ctrl.getHistory);
router.post("/", authorize("admin", "faculty"), ctrl.createOrUpdateRecord);

module.exports = router;
