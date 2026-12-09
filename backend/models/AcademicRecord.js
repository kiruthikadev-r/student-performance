const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

// The 9 ML input features from spec section 6, plus finalExamMarks which
// acts as the training LABEL once a semester is complete (null/undefined
// while the semester is still in progress — exportAcademicRecordsToCSV only
// includes rows where this is set, so in-progress semesters never leak into
// training as if they were finished ones).
const academicRecordSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    semester: { type: Number, required: true },
    academicYear: { type: Number, required: true },

    attendancePercentage: { type: Number, required: true, min: 0, max: 100 },
    previousSemesterMarks: { type: Number, required: true, min: 0, max: 100 },
    internalMarks: { type: Number, required: true, min: 0, max: 100 },
    assignmentCompletion: { type: Number, required: true, min: 0, max: 100 },
    assignmentMarks: { type: Number, required: true, min: 0, max: 100 },
    studyHours: { type: Number, required: true, min: 0, max: 24 },
    classParticipation: { type: Number, required: true, min: 0, max: 10 },
    previousExamScore: { type: Number, required: true, min: 0, max: 100 },
    practicalMarks: { type: Number, required: true, min: 0, max: 100 },

    finalExamMarks: { type: Number, default: null, min: 0, max: 100 },

    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    source: { type: String, enum: ["manual", "csv-upload"], default: "manual" },
  },
  { timestamps: true }
);

academicRecordSchema.index({ student: 1, semester: 1 }, { unique: true });

academicRecordSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("AcademicRecord", academicRecordSchema);
