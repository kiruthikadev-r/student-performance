const catchAsync = require("../utils/catchAsync");
const Student = require("../models/Student");
const AcademicRecord = require("../models/AcademicRecord");
const Prediction = require("../models/Prediction");
const MLModel = require("../models/MLModel");
const { evaluateRecord, recommendationsFor, pickEvaluationBasis } = require("../utils/academicSupport");
const { toCSV } = require("../utils/csvExport");

// Shared by every report endpoint below: either pipes rows/fields through
// json2csv (today's default, unchanged), or — when the client passes
// ?format=json — returns the same rows/fields as plain JSON so the frontend
// can also build an Excel workbook or a PDF from the exact same data instead
// of duplicating each report's row-building logic three times.
function sendReport(req, res, { rows, fields, title, filename }) {
  if (req.query.format === "json") {
    return res.json({ rows, fields, title });
  }
  res.header("Content-Type", "text/csv");
  res.attachment(filename);
  res.send(toCSV(rows.length ? rows : [{}], fields));
}

function categoryFor(marks) {
  if (marks >= 85) return "Excellent";
  if (marks >= 70) return "Good";
  if (marks >= 50) return "Average";
  return "Needs Improvement";
}

// Returns the individual student report as JSON rather than a server-
// rendered PDF — per this project's pure-JavaScript-frontend spec, the
// actual PDF (jsPDF + jspdf-autotable) is generated client-side from this
// data, same library the payslip-equivalent report uses elsewhere.
const studentReportData = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.studentId).populate("user", "name email").populate("department course");
  if (!student) return res.status(404).json({ message: "Student not found" });

  const records = await AcademicRecord.find({ student: student._id }).sort({ semester: 1 }).lean();
  const predictions = await Prediction.find({ student: student._id }).sort({ createdAt: -1 }).lean();
  const latestRecord = records[records.length - 1];
  const evaluation = evaluateRecord(pickEvaluationBasis(latestRecord, predictions[0]));
  const support = { ...evaluation, recommendations: recommendationsFor(evaluation.indicators) };

  res.json({ student, records, predictions, support });
});

const classWiseReport = catchAsync(async (req, res) => {
  const { department, course, semester, section } = req.query;
  const filter = {};
  if (department) filter.department = department;
  if (course) filter.course = course;
  if (semester) filter.semester = Number(semester);
  if (section) filter.section = section;

  const students = await Student.find(filter).populate("user", "name email").populate("department course");
  const rows = [];
  for (const s of students) {
    const latest = await AcademicRecord.findOne({ student: s._id }).sort({ semester: -1 }).lean();
    rows.push({
      studentId: s.studentId,
      name: s.user?.name || "",
      email: s.user?.email || "",
      department: s.department?.name || "",
      course: s.course?.name || "",
      semester: s.semester,
      section: s.section,
      attendancePercentage: latest?.attendancePercentage ?? "",
      internalMarks: latest?.internalMarks ?? "",
      finalExamMarks: latest?.finalExamMarks ?? "",
      category: latest?.finalExamMarks != null ? categoryFor(latest.finalExamMarks) : "",
    });
  }

  const fields = ["studentId", "name", "email", "department", "course", "semester", "section", "attendancePercentage", "internalMarks", "finalExamMarks", "category"];
  sendReport(req, res, { rows, fields, title: "Class-wise Performance Report", filename: "class-wise-report.csv" });
});

const departmentWiseReport = catchAsync(async (req, res) => {
  const students = await Student.find().populate("department");
  const records = await AcademicRecord.find({ finalExamMarks: { $ne: null } }).lean();
  const byDeptStudent = new Map(students.map((s) => [String(s._id), s.department?.name || "Unknown"]));

  const buckets = {};
  for (const r of records) {
    const dept = byDeptStudent.get(String(r.student)) || "Unknown";
    buckets[dept] = buckets[dept] || [];
    buckets[dept].push(r.finalExamMarks);
  }
  const rows = Object.entries(buckets).map(([department, marks]) => ({
    department,
    studentsWithResults: marks.length,
    averageFinalMarks: Math.round((marks.reduce((a, b) => a + b, 0) / marks.length) * 100) / 100,
    highest: Math.max(...marks),
    lowest: Math.min(...marks),
  }));

  sendReport(req, res, {
    rows,
    fields: ["department", "studentsWithResults", "averageFinalMarks", "highest", "lowest"],
    title: "Department-wise Performance Report",
    filename: "department-wise-report.csv",
  });
});

const academicRiskReport = catchAsync(async (req, res) => {
  const students = await Student.find({ isActive: true }).populate("user", "name email").populate("department course");
  const rows = [];
  for (const s of students) {
    const [latest, latestPrediction] = await Promise.all([
      AcademicRecord.findOne({ student: s._id }).sort({ createdAt: -1 }).lean(),
      Prediction.findOne({ student: s._id }).sort({ createdAt: -1 }).lean(),
    ]);
    const evaluation = evaluateRecord(pickEvaluationBasis(latest, latestPrediction));
    rows.push({
      studentId: s.studentId,
      name: s.user?.name || "",
      department: s.department?.name || "",
      semester: s.semester,
      category: evaluation.category,
      riskScore: evaluation.riskScore,
      indicators: evaluation.indicators.join("; "),
    });
  }

  sendReport(req, res, {
    rows,
    fields: ["studentId", "name", "department", "semester", "category", "riskScore", "indicators"],
    title: "Academic Risk Indicator Report",
    filename: "academic-risk-report.csv",
  });
});

const modelComparisonReport = catchAsync(async (req, res) => {
  const run = await MLModel.findOne({ isActive: true }).sort({ createdAt: -1 });
  if (!run) return res.status(404).json({ message: "No trained model run available" });

  const rows = run.results.map((r) => ({
    name: r.name,
    type: r.type,
    isSelected: r.isSelected,
    ...r.metrics,
  }));

  sendReport(req, res, {
    rows,
    fields: Object.keys(rows[0] || { name: "" }),
    title: `Machine Learning Model Comparison Report (${run.version})`,
    filename: `model-comparison-${run.version}.csv`,
  });
});

const semesterWiseReport = catchAsync(async (req, res) => {
  const { semester } = req.query;
  if (!semester) return res.status(400).json({ message: "semester is required" });

  const records = await AcademicRecord.find({ semester: Number(semester) })
    .populate({ path: "student", populate: [{ path: "user", select: "name email" }, { path: "department" }, { path: "course" }] })
    .lean();

  const rows = records.map((r) => ({
    studentId: r.student?.studentId || "",
    name: r.student?.user?.name || "",
    department: r.student?.department?.name || "",
    course: r.student?.course?.name || "",
    attendancePercentage: r.attendancePercentage,
    internalMarks: r.internalMarks,
    finalExamMarks: r.finalExamMarks ?? "",
    category: r.finalExamMarks != null ? categoryFor(r.finalExamMarks) : "",
  }));

  sendReport(req, res, {
    rows,
    fields: ["studentId", "name", "department", "course", "attendancePercentage", "internalMarks", "finalExamMarks", "category"],
    title: `Semester-wise Performance Report (Semester ${semester})`,
    filename: `semester-${semester}-report.csv`,
  });
});

module.exports = {
  studentReportData, classWiseReport, departmentWiseReport, academicRiskReport, modelComparisonReport, semesterWiseReport,
};
