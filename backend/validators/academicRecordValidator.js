const REQUIRED_NUMERIC_FIELDS = [
  "attendancePercentage",
  "previousSemesterMarks",
  "internalMarks",
  "assignmentCompletion",
  "assignmentMarks",
  "studyHours",
  "classParticipation",
  "previousExamScore",
  "practicalMarks",
];

const RANGES = {
  attendancePercentage: [0, 100],
  previousSemesterMarks: [0, 100],
  internalMarks: [0, 100],
  assignmentCompletion: [0, 100],
  assignmentMarks: [0, 100],
  studyHours: [0, 24],
  classParticipation: [0, 10],
  previousExamScore: [0, 100],
  practicalMarks: [0, 100],
  finalExamMarks: [0, 100],
};

// Validates one parsed CSV/Excel row for the Academic Records upload.
// Returns { errors: string[], normalized: {...} } — normalized is only
// meaningful when errors is empty.
function validateRow(row, index) {
  const errors = [];
  const studentKey = (row.studentId || row.email || "").toString().trim();
  if (!studentKey) errors.push(`Row ${index}: missing studentId or email`);

  const semester = Number(row.semester);
  if (!Number.isFinite(semester) || semester < 1) errors.push(`Row ${index}: invalid semester`);

  const academicYear = Number(row.academicYear);
  if (!Number.isFinite(academicYear)) errors.push(`Row ${index}: invalid academicYear`);

  const normalized = { semester, academicYear };
  for (const field of REQUIRED_NUMERIC_FIELDS) {
    const raw = row[field];
    if (raw === undefined || raw === "" || raw === null) {
      errors.push(`Row ${index}: missing value for ${field}`);
      continue;
    }
    const value = Number(raw);
    const [min, max] = RANGES[field];
    if (!Number.isFinite(value) || value < min || value > max) {
      errors.push(`Row ${index}: ${field} must be a number between ${min} and ${max}`);
      continue;
    }
    normalized[field] = value;
  }

  if (row.finalExamMarks !== undefined && row.finalExamMarks !== "") {
    const value = Number(row.finalExamMarks);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      errors.push(`Row ${index}: finalExamMarks must be a number between 0 and 100`);
    } else {
      normalized.finalExamMarks = value;
    }
  }

  return { studentKey, errors, normalized };
}

module.exports = { validateRow, REQUIRED_NUMERIC_FIELDS };
