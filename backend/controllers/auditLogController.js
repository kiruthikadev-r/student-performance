const catchAsync = require("../utils/catchAsync");
const AuditLog = require("../models/AuditLog");

const listAuditLogs = catchAsync(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const total = await AuditLog.countDocuments();
  const logs = await AuditLog.find()
    .populate("user", "name email role")
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));
  res.json({ logs, total, page: Number(page), limit: Number(limit) });
});

module.exports = { listAuditLogs };
