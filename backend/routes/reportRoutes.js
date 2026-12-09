const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/reportController");

const router = express.Router();
router.use(protect, authorize("admin", "faculty"));

router.get("/student/:studentId/data", ctrl.studentReportData);
router.get("/class", ctrl.classWiseReport);
router.get("/department", ctrl.departmentWiseReport);
router.get("/risk", ctrl.academicRiskReport);
router.get("/model-comparison", ctrl.modelComparisonReport);
router.get("/semester", ctrl.semesterWiseReport);

module.exports = router;
