const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { csvUpload } = require("../middleware/upload");
const ctrl = require("../controllers/datasetController");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/", ctrl.listDatasets);
router.post("/preview", csvUpload.single("file"), ctrl.previewDataset);
router.post("/commit", ctrl.commitDataset);
router.delete("/:id", ctrl.deleteDataset);

module.exports = router;
