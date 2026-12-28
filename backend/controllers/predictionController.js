const catchAsync = require("../utils/catchAsync");
const Prediction = require("../models/Prediction");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const MLModel = require("../models/MLModel");
const { predictOne } = require("../ml/predictModel");
const { RANGES } = require("../validators/predictionValidator");
const { evaluateRecord, recommendationsFor } = require("../utils/academicSupport");
const { notify } = require("../services/notificationService");
const { logAction } = require("../utils/audit");

const FEATURE_KEYS = Object.keys(RANGES);

function validateInputs(body) {
  const errors = [];
  const inputs = {};
  for (const key of FEATURE_KEYS) {
    const value = Number(body[key]);
    const [min, max] = RANGES[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      errors.push(`${key} must be a number between ${min} and ${max}`);
      continue;
    }
    inputs[key] = value;
  }
  return { errors, inputs };
}

const runPrediction = catchAsync(async (req, res) => {
  const { studentId } = req.body;
  if (!studentId) return res.status(400).json({ message: "studentId is required" });

  const student = await Student.findById(studentId).populate("user", "name email");
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (req.user.role === "faculty") {
    const faculty = await Faculty.findOne({ user: req.user._id });
    if (String(student.assignedFaculty) !== String(faculty?._id)) {
      return res.status(403).json({ message: "Not authorized for this student" });
    }
  }

  const { errors, inputs } = validateInputs(req.body);
  if (errors.length) return res.status(400).json({ message: "Invalid input", errors });

  const activeModel = await MLModel.findOne({ isActive: true });
  if (!activeModel) {
    return res.status(400).json({ message: "No trained model is available yet — an administrator needs to train one first." });
  }

  let mlResult;
  try {
    mlResult = await predictOne(inputs);
  } catch (err) {
    return res.status(err.statusCode || 400).json({ message: err.message });
  }

  const prediction = await Prediction.create({
    student: student._id,
    inputs,
    predictedScore: mlResult.predicted_score,
    predictedGrade: mlResult.predicted_grade,
    performanceCategory: mlResult.performance_category,
    regressionModel: mlResult.regression_model,
    classificationModel: mlResult.classification_model,
    modelVersion: mlResult.model_version,
    createdBy: req.user._id,
  });

  await notify(student.user._id, "prediction-generated", "A new performance prediction has been generated for you.");
  await logAction(req, "run-prediction", { student: student._id, predictedScore: mlResult.predicted_score });

  // Improvement suggestions are the same transparent, rule-based academic-
  // support indicators used elsewhere (spec section 11), evaluated against
  // the SAME inputs the prediction itself just ran on (not a separate,
  // possibly stale stored record) — a user typing 100% attendance into this
  // very form must never be told "Low attendance" back, since that input is
  // exactly what they're asking the model to reason about right now.
  const support = evaluateRecord(inputs);

  res.status(201).json({
    prediction,
    academicIndicators: support.indicators,
    recommendations: recommendationsFor(support.indicators),
    disclaimer: "This prediction is a statistical estimate based on historical data and is NOT a guaranteed examination result.",
  });
});

const getStudentPredictions = catchAsync(async (req, res) => {
  const { studentId } = req.params;

  if (req.user.role === "student") {
    const own = await Student.findOne({ user: req.user._id });
    if (!own || String(own._id) !== String(studentId)) return res.status(403).json({ message: "Not authorized" });
  } else if (req.user.role === "faculty") {
    const faculty = await Faculty.findOne({ user: req.user._id });
    const student = await Student.findById(studentId);
    if (!student || String(student.assignedFaculty) !== String(faculty?._id)) {
      return res.status(403).json({ message: "Not authorized" });
    }
  }

  const predictions = await Prediction.find({ student: studentId }).sort({ createdAt: -1 });
  res.json({ predictions });
});

const listRecentPredictions = catchAsync(async (req, res) => {
  const predictions = await Prediction.find()
    .populate({ path: "student", populate: { path: "user", select: "name" } })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ predictions });
});

module.exports = { runPrediction, getStudentPredictions, listRecentPredictions };
