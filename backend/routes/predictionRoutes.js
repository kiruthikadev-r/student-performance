const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/predictionController");

const router = express.Router();
router.use(protect);

router.post("/", authorize("admin", "faculty"), ctrl.runPrediction);
router.get("/recent", authorize("admin", "faculty"), ctrl.listRecentPredictions);
router.get("/student/:studentId", authorize("admin", "faculty", "student"), ctrl.getStudentPredictions);

module.exports = router;
