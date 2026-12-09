const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const auditLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: "" },
  },
  { timestamps: true }
);

auditLogSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("AuditLog", auditLogSchema);
