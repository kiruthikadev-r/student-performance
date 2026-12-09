const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/mlController");

const router = express.Router();
router.use(protect);

router.get("/runs", authorize("admin"), ctrl.listModelRuns);
router.get("/active", authorize("admin", "faculty"), ctrl.getActiveModel);
router.post("/train", authorize("admin"), ctrl.trainModel);

module.exports = router;
