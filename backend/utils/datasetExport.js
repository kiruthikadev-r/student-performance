const fs = require("fs");
const path = require("path");
const { toCSV } = require("./csvExport");

const FEATURE_FIELDS = [
  "attendancePercentage",
  "previousSemesterMarks",
  "internalMarks",
  "assignmentCompletion",
  "assignmentMarks",
  "studyHours",
  "classParticipation",
  "previousExamScore",
  "practicalMarks",
  "finalExamMarks",
];

const EXPORT_DIR = path.join(__dirname, "..", "ml", "datasets", "exported");

// Exports every AcademicRecord that has a recorded finalExamMarks (i.e. a
// completed semester) as a flat feature CSV the in-process ML pipeline can
// train on. Kept separate from the raw "ML Dataset upload" flow (section
// 7/8 of the spec): this path trains on the institution's own real
// academic records, while dataset upload lets an admin train on an
// external/synthetic CSV instead. Both end up calling runTraining() with a
// file path.
async function exportAcademicRecordsToCSV(AcademicRecord) {
  const records = await AcademicRecord.find({ finalExamMarks: { $ne: null } }).lean();
  const rows = records.map((r) => {
    const row = {};
    for (const f of FEATURE_FIELDS) row[f] = r[f];
    return row;
  });

  if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const filePath = path.join(EXPORT_DIR, `academic-records-${Date.now()}.csv`);
  fs.writeFileSync(filePath, toCSV(rows.length ? rows : [{}], FEATURE_FIELDS));
  return { filePath, rowCount: rows.length };
}

module.exports = { exportAcademicRecordsToCSV, FEATURE_FIELDS, EXPORT_DIR };
