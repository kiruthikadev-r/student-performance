// Single source of truth for the rule-based (non-ML) academic-support
// categorization described in spec section 11. Used by both the dedicated
// "Early Academic Support" listing and the dashboards, so the two can never
// disagree on what counts as "needs support".
//
// This is intentionally NOT the ML classifier output — it is a transparent,
// explainable rule layer that flags risk indicators a human can inspect,
// separate from (and shown alongside) the model's predicted category.

const THRESHOLDS = {
  lowAttendance: 75,
  lowInternalMarks: 50,
  lowAssignmentCompletion: 70,
  lowStudyHours: 2,
  lowClassParticipation: 5,
};

function evaluateRecord(record) {
  if (!record) {
    return { indicators: [], riskScore: 0, category: "Good Progress" };
  }
  const indicators = [];

  if (record.attendancePercentage < THRESHOLDS.lowAttendance) indicators.push("Low attendance");
  if (record.internalMarks < THRESHOLDS.lowInternalMarks) indicators.push("Low internal marks");
  if (record.assignmentCompletion < THRESHOLDS.lowAssignmentCompletion) indicators.push("Incomplete assignments");
  if (record.studyHours < THRESHOLDS.lowStudyHours) indicators.push("Low study hours");
  if (record.classParticipation < THRESHOLDS.lowClassParticipation) indicators.push("Low class participation");
  if (
    typeof record.previousSemesterMarks === "number" &&
    typeof record.previousExamScore === "number" &&
    record.previousExamScore < record.previousSemesterMarks - 10
  ) {
    indicators.push("Declining academic performance");
  }

  const riskScore = indicators.length;
  let category = "Good Progress";
  if (riskScore >= 3) category = "Needs Academic Support";
  else if (riskScore >= 1) category = "Moderate Progress";

  return { indicators, riskScore, category };
}

const RECOMMENDATIONS = {
  "Low attendance": "Improve attendance — aim for at least 75% to stay eligible for exams.",
  "Low internal marks": "Meet faculty for academic guidance on weaker subjects.",
  "Incomplete assignments": "Complete pending assignments as soon as possible.",
  "Low study hours": "Improve study schedules — set aside dedicated daily study time.",
  "Low class participation": "Attend additional practice sessions and participate more in class.",
  "Declining academic performance": "Meet faculty for academic guidance — recent scores are trending down.",
};

function recommendationsFor(indicators) {
  return indicators.map((i) => RECOMMENDATIONS[i]).filter(Boolean);
}

// A "Predict Performance" run reads the same 9 fields as an AcademicRecord,
// so whichever is more recent — a saved semester record, or a just-run
// prediction — is the one that reflects the student's current standing.
// Used everywhere evaluateRecord() is called against "the student's latest
// data" (dashboards, Early Academic Support) so a fresh prediction is never
// silently ignored in favor of a stale/absent academic record.
function pickEvaluationBasis(latestRecord, latestPrediction) {
  if (latestRecord && latestPrediction) {
    return latestPrediction.createdAt > latestRecord.createdAt ? latestPrediction.inputs : latestRecord;
  }
  if (latestPrediction) return latestPrediction.inputs;
  if (latestRecord) return latestRecord;
  return null;
}

module.exports = { THRESHOLDS, evaluateRecord, recommendationsFor, pickEvaluationBasis };
