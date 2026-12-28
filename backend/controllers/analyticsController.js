const dayjs = require("dayjs");
const catchAsync = require("../utils/catchAsync");
const AcademicRecord = require("../models/AcademicRecord");
const Student = require("../models/Student");

function avg(arr) {
  return arr.length ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100 : 0;
}

function categoryFor(marks) {
  if (marks >= 85) return "Excellent";
  if (marks >= 70) return "Good";
  if (marks >= 50) return "Average";
  return "Needs Improvement";
}

const getAnalytics = catchAsync(async (req, res) => {
  const { department, course, semester, academicYear, section } = req.query;
  const studentFilter = {};
  if (department) studentFilter.department = department;
  if (course) studentFilter.course = course;
  if (academicYear) studentFilter.academicYear = Number(academicYear);
  if (section) studentFilter.section = section;

  const students = await Student.find(studentFilter).select("_id department").populate("department", "name");
  const studentIds = students.map((s) => s._id);
  const deptByStudent = new Map(students.map((s) => [String(s._id), s.department?.name || "Unknown"]));

  const recordFilter = { student: { $in: studentIds } };
  if (semester) recordFilter.semester = Number(semester);

  const records = await AcademicRecord.find(recordFilter).lean();
  const finalized = records.filter((r) => r.finalExamMarks !== null && r.finalExamMarks !== undefined);

  const scatterFields = [
    ["attendancePercentage", "attendanceVsFinal"],
    ["internalMarks", "internalVsFinal"],
    ["studyHours", "studyHoursVsFinal"],
    ["assignmentCompletion", "assignmentCompletionVsFinal"],
  ];
  const scatter = {};
  for (const [field, key] of scatterFields) {
    scatter[key] = finalized.map((r) => ({ x: r[field], y: r.finalExamMarks }));
  }

  const byDept = {};
  for (const r of finalized) {
    const dept = deptByStudent.get(String(r.student)) || "Unknown";
    byDept[dept] = byDept[dept] || [];
    byDept[dept].push(r.finalExamMarks);
  }
  const departmentWise = Object.entries(byDept).map(([department, marks]) => ({ department, averageMarks: avg(marks), count: marks.length }));

  const bySemester = {};
  for (const r of finalized) {
    bySemester[r.semester] = bySemester[r.semester] || [];
    bySemester[r.semester].push(r.finalExamMarks);
  }
  const semesterWise = Object.entries(bySemester)
    .map(([sem, marks]) => ({ semester: Number(sem), averageMarks: avg(marks), count: marks.length }))
    .sort((a, b) => a.semester - b.semester);

  const categoryCounts = { Excellent: 0, Good: 0, Average: 0, "Needs Improvement": 0 };
  for (const r of finalized) categoryCounts[categoryFor(r.finalExamMarks)]++;
  const categoryDistribution = Object.entries(categoryCounts).map(([category, count]) => ({ category, count }));

  const byMonth = {};
  for (const r of finalized) {
    const month = dayjs(r.updatedAt).format("YYYY-MM");
    byMonth[month] = byMonth[month] || [];
    byMonth[month].push(r.finalExamMarks);
  }
  const monthlyTrend = Object.entries(byMonth)
    .map(([month, marks]) => ({ month, averageMarks: avg(marks), count: marks.length }))
    .sort((a, b) => (a.month > b.month ? 1 : -1));

  const gradeOf = (marks) => (marks >= 90 ? "A+" : marks >= 80 ? "A" : marks >= 70 ? "B" : marks >= 60 ? "C" : marks >= 50 ? "D" : "F");
  // Pre-initialized with every grade at 0, same as categoryCounts above, so
  // a grade nobody currently has doesn't just silently vanish from the
  // chart — a chart that drops empty buckets while a sibling chart (the
  // category pie) keeps them is exactly what made the two look like their
  // counts "didn't match" even though the totals always agreed.
  const gradeCounts = { "A+": 0, A: 0, B: 0, C: 0, D: 0, F: 0 };
  for (const r of finalized) gradeCounts[gradeOf(r.finalExamMarks)]++;
  const gradeDistribution = Object.entries(gradeCounts).map(([grade, count]) => ({ grade, count }));

  res.json({
    totalRecords: records.length,
    finalizedRecords: finalized.length,
    performanceDistribution: categoryDistribution,
    departmentWise,
    semesterWise,
    monthlyTrend,
    gradeDistribution,
    scatter,
  });
});

module.exports = { getAnalytics };
