const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    durationYears: { type: Number, default: 4 },
  },
  { timestamps: true }
);

courseSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Course", courseSchema);
