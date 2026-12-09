const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

// One document per training run, snapshotting every candidate model's
// metrics (not just the winner) so the Model Comparison page has something
// to show. The active regression/classification model for live /predict
// calls is whichever run has isActive: true (set atomically by the
// training controller when a new run completes).
const modelResultSchema = new mongoose.Schema(
  {
    name: String,
    type: { type: String, enum: ["regression", "classification"] },
    metrics: mongoose.Schema.Types.Mixed,
    filePath: String,
    isSelected: Boolean,
  },
  { _id: false }
);

const mlModelSchema = new mongoose.Schema(
  {
    version: { type: String, required: true, unique: true },
    datasetRowCount: { type: Number, default: 0 },
    results: [modelResultSchema],
    selectedRegressionModel: String,
    selectedClassificationModel: String,
    isActive: { type: Boolean, default: false },
    trainedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

mlModelSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("MLModel", mlModelSchema);
