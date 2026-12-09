const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/dashboardController");

const router = express.Router();
router.use(protect);

router.get("/admin", authorize("admin"), ctrl.getAdminDashboard);
router.get("/faculty", authorize("faculty"), ctrl.getFacultyDashboard);
router.get("/student", authorize("student"), ctrl.getStudentDashboard);

module.exports = router;
