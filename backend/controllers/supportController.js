const catchAsync = require("../utils/catchAsync");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const AcademicRecord = require("../models/AcademicRecord");
const Prediction = require("../models/Prediction");
const { evaluateRecord, recommendationsFor, pickEvaluationBasis } = require("../utils/academicSupport");

const listAcademicSupport = catchAsync(async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role === "faculty") {
    const faculty = await Faculty.findOne({ user: req.user._id });
    filter.assignedFaculty = faculty?._id;
  }
  if (req.query.department) filter.department = req.query.department;
  if (req.query.semester) filter.semester = Number(req.query.semester);

  const students = await Student.find(filter).populate("user", "name email").populate("department course");

  const rows = await Promise.all(
    students.map(async (student) => {
      const [latestRecord, latestPrediction] = await Promise.all([
        AcademicRecord.findOne({ student: student._id }).sort({ createdAt: -1 }),
        Prediction.findOne({ student: student._id }).sort({ createdAt: -1 }),
      ]);

      // `source` tells the frontend which one was used (a saved semester
      // record vs. a just-run prediction) so this never looks like a second,
      // disagreeing system — see pickEvaluationBasis's header comment.
      const basis = pickEvaluationBasis(latestRecord, latestPrediction);
      const source = basis === null ? "none" : basis === latestRecord ? "record" : "prediction";

      const evaluation = evaluateRecord(basis);
      return {
        student,
        latestRecord,
        latestPrediction,
        source,
        asOf: source === "prediction" ? latestPrediction.createdAt : source === "record" ? latestRecord.createdAt : null,
        ...evaluation,
        recommendations: recommendationsFor(evaluation.indicators),
      };
    })
  );

  const summary = {
    "Good Progress": rows.filter((r) => r.category === "Good Progress").length,
    "Moderate Progress": rows.filter((r) => r.category === "Moderate Progress").length,
    "Needs Academic Support": rows.filter((r) => r.category === "Needs Academic Support").length,
  };

  res.json({ rows: rows.sort((a, b) => b.riskScore - a.riskScore), summary });
});

module.exports = { listAcademicSupport };
