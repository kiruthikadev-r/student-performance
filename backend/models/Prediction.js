const mongoose = require("mongoose");
const toJSONPlugin = require("../utils/toJSONPlugin");

const predictionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    inputs: {
      attendancePercentage: Number,
      previousSemesterMarks: Number,
      internalMarks: Number,
      assignmentCompletion: Number,
      assignmentMarks: Number,
      studyHours: Number,
      classParticipation: Number,
      previousExamScore: Number,
      practicalMarks: Number,
    },
    predictedScore: { type: Number, required: true },
    predictedGrade: { type: String, required: true },
    performanceCategory: {
      type: String,
      enum: ["Excellent", "Good", "Average", "Needs Improvement"],
      required: true,
    },
    regressionModel: { type: String, required: true },
    classificationModel: { type: String, required: true },
    modelVersion: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

predictionSchema.plugin(toJSONPlugin);

module.exports = mongoose.model("Prediction", predictionSchema);
