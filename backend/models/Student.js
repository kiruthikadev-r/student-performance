const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    studentId: { type: String, required: true, unique: true },
    phone: { type: String, trim: true, default: "" },
    gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
    dateOfBirth: { type: Date, default: null },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    academicYear: { type: Number, required: true },
    semester: { type: Number, required: true },
    section: { type: String, trim: true, default: "A" },
    admissionYear: { type: Number, required: true },
    profilePhoto: { type: String, default: "" },
    assignedFaculty: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty", default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

studentSchema.index({ department: 1, semester: 1, section: 1 });

studentSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Student", studentSchema);
