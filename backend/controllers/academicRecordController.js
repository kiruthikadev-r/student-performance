const fs = require("fs");
const catchAsync = require("../utils/catchAsync");
const AcademicRecord = require("../models/AcademicRecord");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const User = require("../models/User");
const Prediction = require("../models/Prediction");
const { parseSheet } = require("../utils/sheetParser");
const { validateRow } = require("../validators/academicRecordValidator");
const { evaluateRecord, recommendationsFor, pickEvaluationBasis } = require("../utils/academicSupport");
const { notify } = require("../services/notificationService");
const { logAction } = require("../utils/audit");
const { toCSV } = require("../utils/csvExport");

async function assertFacultyCanAccessStudent(req, studentId) {
  if (req.user.role !== "faculty") return;
  const faculty = await Faculty.findOne({ user: req.user._id });
  const student = await Student.findById(studentId);
  if (!student || String(student.assignedFaculty) !== String(faculty?._id)) {
    const err = new Error("Not authorized for this student");
    err.statusCode = 403;
    throw err;
  }
}

const getHistory = catchAsync(async (req, res) => {
  const { studentId } = req.params;

  if (req.user.role === "student") {
    const own = await Student.findOne({ user: req.user._id });
    if (!own || String(own._id) !== String(studentId)) {
      return res.status(403).json({ message: "Not authorized" });
    }
  } else {
    await assertFacultyCanAccessStudent(req, studentId);
  }

  const records = await AcademicRecord.find({ student: studentId }).sort({ semester: 1 });
  const latest = records[records.length - 1];
  const latestPrediction = await Prediction.findOne({ student: studentId }).sort({ createdAt: -1 });
  const support = evaluateRecord(pickEvaluationBasis(latest, latestPrediction));
  res.json({ records, support: { ...support, recommendations: recommendationsFor(support.indicators) } });
});

const createOrUpdateRecord = catchAsync(async (req, res) => {
  const { student } = req.body;
  if (!student) return res.status(400).json({ message: "student is required" });
  await assertFacultyCanAccessStudent(req, student);

  const payload = { ...req.body, enteredBy: req.user._id, source: "manual" };
  const existing = await AcademicRecord.findOne({ student, semester: payload.semester });
  const wasFinalized = existing && existing.finalExamMarks !== null && existing.finalExamMarks !== undefined;

  const record = await AcademicRecord.findOneAndUpdate(
    { student, semester: payload.semester },
    payload,
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const studentDoc = await Student.findById(student);
  const isNewFinalization = !wasFinalized && record.finalExamMarks !== null && record.finalExamMarks !== undefined;

  if (!existing) {
    await notify(studentDoc.user, "academic-record-added", `Academic record added for semester ${record.semester}.`);
  } else if (isNewFinalization) {
    await notify(studentDoc.user, "semester-results-published", `Semester ${record.semester} results have been published.`);
  }

  await logAction(req, existing ? "update-academic-record" : "create-academic-record", { student, semester: record.semester });
  res.status(existing ? 200 : 201).json({ record });
});

const downloadTemplate = catchAsync(async (req, res) => {
  const headers = [
    "studentId", "semester", "academicYear", "attendancePercentage", "previousSemesterMarks",
    "internalMarks", "assignmentCompletion", "assignmentMarks", "studyHours",
    "classParticipation", "previousExamScore", "practicalMarks", "finalExamMarks",
  ];
  const csv = toCSV([{}], headers);
  res.header("Content-Type", "text/csv");
  res.attachment("academic-records-template.csv");
  res.send(csv);
});

const previewUpload = catchAsync(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const rows = parseSheet(req.file.path);

  const results = [];
  for (let i = 0; i < rows.length; i++) {
    const { studentKey, errors, normalized } = validateRow(rows[i], i + 2);
    let student = null;
    if (studentKey) {
      student = await Student.findOne({ studentId: studentKey }).populate("user", "name email");
      if (!student && studentKey.includes("@")) {
        const user = await User.findOne({ email: studentKey.toLowerCase(), role: "student" });
        if (user) student = await Student.findOne({ user: user._id }).populate("user", "name email");
      }
      if (!student) errors.push(`Row ${i + 2}: no matching student for "${studentKey}"`);
    }
    if (req.user.role === "faculty" && student) {
      const faculty = await Faculty.findOne({ user: req.user._id });
      if (String(student.assignedFaculty) !== String(faculty?._id)) {
        errors.push(`Row ${i + 2}: student "${studentKey}" is not assigned to you`);
      }
    }
    results.push({
      row: i + 2,
      studentKey,
      studentName: student?.user?.name || null,
      valid: errors.length === 0,
      errors,
      data: normalized,
    });
  }

  fs.unlink(req.file.path, () => {});
  const validCount = results.filter((r) => r.valid).length;
  res.json({ totalRows: rows.length, validCount, invalidCount: rows.length - validCount, results });
});

const commitUpload = catchAsync(async (req, res) => {
  const { rows } = req.body; // array of { studentKey, data } already validated client-side from the preview step
  if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ message: "No rows to commit" });

  let committed = 0;
  const errors = [];
  for (const row of rows) {
    try {
      const student = await Student.findOne({ studentId: row.studentKey });
      if (!student) {
        errors.push(`${row.studentKey}: student not found`);
        continue;
      }
      await assertFacultyCanAccessStudent(req, student._id);
      await AcademicRecord.findOneAndUpdate(
        { student: student._id, semester: row.data.semester },
        { ...row.data, student: student._id, enteredBy: req.user._id, source: "csv-upload" },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
      await notify(student.user, "academic-record-added", `Academic record added for semester ${row.data.semester} (bulk upload).`);
      committed++;
    } catch (err) {
      errors.push(`${row.studentKey}: ${err.message}`);
    }
  }

  await logAction(req, "bulk-upload-academic-records", { committed, failed: errors.length });
  res.json({ committed, failed: errors.length, errors });
});

module.exports = { getHistory, createOrUpdateRecord, downloadTemplate, previewUpload, commitUpload };
