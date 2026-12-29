const catchAsync = require("../utils/catchAsync");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const AcademicRecord = require("../models/AcademicRecord");
const Prediction = require("../models/Prediction");
const MLModel = require("../models/MLModel");
const { evaluateRecord, pickEvaluationBasis } = require("../utils/academicSupport");
const { syncSemesters } = require("./studentController");

// Groups a set of AcademicRecords/Predictions by student id, keeping only
// the most recently created one per student — used so "latest standing"
// never ignores a Predict Performance run that's newer than any saved
// AcademicRecord (see pickEvaluationBasis's header comment).
function latestPerStudent(docs) {
  const map = new Map();
  for (const doc of docs) {
    const key = String(doc.student);
    const existing = map.get(key);
    if (!existing || doc.createdAt > existing.createdAt) map.set(key, doc);
  }
  return map;
}

function avg(arr) {
  return arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : 0;
}
function categoryFor(marks) {
  if (marks >= 85) return "Excellent";
  if (marks >= 70) return "Good";
  if (marks >= 50) return "Average";
  return "Needs Improvement";
}

const getAdminDashboard = catchAsync(async (req, res) => {
  await syncSemesters();
  const [totalStudents, totalFaculty, allRecords, students, allPredictions] = await Promise.all([
    Student.countDocuments({ isActive: true }),
    Faculty.countDocuments({ isActive: true }),
    AcademicRecord.find().lean(),
    Student.find({ isActive: true }).select("_id"),
    Prediction.find().select("student inputs createdAt").lean(),
  ]);

  const finalized = allRecords.filter((r) => r.finalExamMarks !== null && r.finalExamMarks !== undefined);
  const latestRecordByStudent = latestPerStudent(allRecords);
  const latestPredictionByStudent = latestPerStudent(allPredictions);

  let atRisk = 0;
  let goodPerformance = 0;
  for (const s of students) {
    const key = String(s._id);
    const basis = pickEvaluationBasis(latestRecordByStudent.get(key), latestPredictionByStudent.get(key));
    const { category } = evaluateRecord(basis);
    if (category === "Needs Academic Support") atRisk++;
    if (category === "Good Progress") goodPerformance++;
  }

  const categoryCounts = { Excellent: 0, Good: 0, Average: 0, "Needs Improvement": 0 };
  for (const r of finalized) categoryCounts[categoryFor(r.finalExamMarks)]++;

  const bySemester = {};
  for (const r of finalized) {
    bySemester[r.semester] = bySemester[r.semester] || [];
    bySemester[r.semester].push(r.finalExamMarks);
  }
  const semesterTrend = Object.entries(bySemester)
    .map(([sem, marks]) => ({ semester: Number(sem), averageMarks: avg(marks) }))
    .sort((a, b) => a.semester - b.semester);

  const activeRun = await MLModel.findOne({ isActive: true }).sort({ createdAt: -1 });
  const recentPredictions = await Prediction.find()
    .populate({ path: "student", populate: { path: "user", select: "name" } })
    .sort({ createdAt: -1 })
    .limit(5);
  const recentStudents = await Student.find({ isActive: true }).populate("user", "name").sort({ createdAt: -1 }).limit(5);

  res.json({
    stats: {
      totalStudents,
      totalFaculty,
      averageAttendance: avg(allRecords.map((r) => r.attendancePercentage)),
      averageInternalMarks: avg(allRecords.map((r) => r.internalMarks)),
      studentsAtRisk: atRisk,
      studentsGoodPerformance: goodPerformance,
    },
    charts: {
      performanceDistribution: Object.entries(categoryCounts).map(([category, count]) => ({ category, count })),
      semesterTrend,
    },
    modelSummary: activeRun
      ? { version: activeRun.version, selectedRegressionModel: activeRun.selectedRegressionModel, selectedClassificationModel: activeRun.selectedClassificationModel, trainedAt: activeRun.createdAt }
      : null,
    recentStudents,
    recentPredictions,
  });
});

const getFacultyDashboard = catchAsync(async (req, res) => {
  await syncSemesters();
  const faculty = await Faculty.findOne({ user: req.user._id });
  const students = await Student.find({ assignedFaculty: faculty?._id, isActive: true });
  const studentIds = students.map((s) => s._id);
  const [records, allPredictions] = await Promise.all([
    AcademicRecord.find({ student: { $in: studentIds } }).lean(),
    Prediction.find({ student: { $in: studentIds } }).select("student inputs createdAt").lean(),
  ]);

  const latestRecordByStudent = latestPerStudent(records);
  const latestPredictionByStudent = latestPerStudent(allPredictions);
  let atRisk = 0;
  for (const s of students) {
    const key = String(s._id);
    const basis = pickEvaluationBasis(latestRecordByStudent.get(key), latestPredictionByStudent.get(key));
    if (evaluateRecord(basis).category === "Needs Academic Support") atRisk++;
  }

  const predictions = await Prediction.find({ student: { $in: studentIds } }).sort({ createdAt: -1 }).limit(5);

  res.json({
    stats: {
      totalStudents: students.length,
      averageAttendance: avg(records.map((r) => r.attendancePercentage)),
      studentsAtRisk: atRisk,
      recordsEntered: records.length,
    },
    recentPredictions: predictions,
  });
});

const getStudentDashboard = catchAsync(async (req, res) => {
  await syncSemesters();
  const student = await Student.findOne({ user: req.user._id });
  if (!student) return res.status(404).json({ message: "Student profile not found" });

  const records = await AcademicRecord.find({ student: student._id }).sort({ semester: 1 });
  const latest = records[records.length - 1];
  const prediction = await Prediction.findOne({ student: student._id }).sort({ createdAt: -1 });
  const support = evaluateRecord(pickEvaluationBasis(latest, prediction));

  res.json({
    latestRecord: latest || null,
    records,
    latestPrediction: prediction,
    support,
  });
});

module.exports = { getAdminDashboard, getFacultyDashboard, getStudentDashboard };
