const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const departmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true, uppercase: true, unique: true },
  },
  { timestamps: true }
);

departmentSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Department", departmentSchema);
