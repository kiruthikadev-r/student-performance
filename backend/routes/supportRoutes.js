const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { listAcademicSupport } = require("../controllers/supportController");

const router = express.Router();
router.use(protect, authorize("admin", "faculty"));

router.get("/", listAcademicSupport);

module.exports = router;
