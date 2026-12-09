const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const facultySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    facultyId: { type: String, required: true, unique: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    designation: { type: String, trim: true, default: "Faculty" },
    phone: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

facultySchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Faculty", facultySchema);
