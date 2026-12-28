const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const studentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    studentId: { type: String, required: true, unique: true },
    phone: { type: String, required: true, trim: true },
    gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
    dateOfBirth: { type: Date, default: null },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    academicYear: { type: Number, required: true },
    semester: { type: Number, required: true },
    section: { type: String, trim: true, default: "A" },
    admissionYear: { type: Number, required: true },
    // Actual date the student joined — the single source of truth the
    // semester auto-progression (backend/utils/semesterSchedule.js) is
    // computed from. admissionYear is kept only for backward-compatible
    // display and is always derived from this on create.
    joinDate: { type: Date, required: true },
    profilePhoto: { type: String, default: "" },
    assignedFaculty: { type: mongoose.Schema.Types.ObjectId, ref: "Faculty", default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

studentSchema.index({ department: 1, semester: 1, section: 1 });

studentSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Student", studentSchema);
