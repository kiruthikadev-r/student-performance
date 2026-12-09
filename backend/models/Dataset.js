const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const datasetSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    storedPath: { type: String, required: true },
    rowCount: { type: Number, default: 0 },
    columnCount: { type: Number, default: 0 },
    columns: [{ type: String }],
    missingValueCount: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["Uploaded", "Validated", "Used for Training"], default: "Uploaded" },
    isSynthetic: { type: Boolean, default: true },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

datasetSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Dataset", datasetSchema);
