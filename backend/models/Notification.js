const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "academic-record-added",
        "prediction-generated",
        "faculty-feedback",
        "improvement-recommendation",
        "semester-results-published",
        "general",
      ],
      default: "general",
    },
    message: { type: String, required: true },
    link: { type: String, default: "" },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

notificationSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Notification", notificationSchema);
