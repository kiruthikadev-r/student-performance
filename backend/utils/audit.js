const AuditLog = require("../models/AuditLog");

async function logAction(req, action, details = {}) {
  try {
    await AuditLog.create({
      user: req.user?._id,
      action,
      details,
      ip: req.ip,
    });
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
}

module.exports = { logAction };
