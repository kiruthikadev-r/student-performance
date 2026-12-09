const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { getAnalytics } = require("../controllers/analyticsController");

const router = express.Router();
router.use(protect, authorize("admin", "faculty"));

router.get("/", getAnalytics);

module.exports = router;
