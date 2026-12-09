const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { listAuditLogs } = require("../controllers/auditLogController");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/", listAuditLogs);

module.exports = router;
