// Valid input ranges for the live "Predict Performance" form (spec section
// 10) — intentionally the same ranges as the AcademicRecord schema, since
// predictions are made with the same 9 features the model was trained on.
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
};

module.exports = { RANGES };
