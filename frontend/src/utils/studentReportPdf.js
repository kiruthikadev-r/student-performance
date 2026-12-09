import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

// Builds the individual student performance report client-side (jsPDF +
// jspdf-autotable), from the JSON the backend's /reports/student/:id/data
// endpoint returns — the one PDF report in this app; every other report
// type is CSV (download via the browser directly), matching the spec's
// "PDF and CSV exports" split.
export function downloadStudentReportPdf({ student, records, predictions, support }) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text("Individual Student Performance Report", 105, 15, { align: "center" });

  doc.setFontSize(10);
  doc.text(`Student: ${student.user?.name || ""} (${student.studentId})`, 14, 26);
  doc.text(`Department: ${student.department?.name || "-"}   Course: ${student.course?.name || "-"}`, 14, 32);
  doc.text(`Semester: ${student.semester}   Section: ${student.section}`, 14, 38);
  doc.text(`Generated: ${dayjs().format("DD MMM YYYY, HH:mm")}`, 14, 44);

  autoTable(doc, {
    startY: 50,
    head: [["Sem", "Attendance %", "Internal", "Assignments %", "Study Hrs", "Final Marks"]],
    body: records.map((r) => [
      r.semester, r.attendancePercentage, r.internalMarks, r.assignmentCompletion, r.studyHours,
      r.finalExamMarks ?? "Pending",
    ]),
    theme: "grid",
    headStyles: { fillColor: [205, 28, 24] },
    styles: { fontSize: 8 },
  });

  let y = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.text("Latest Prediction", 14, y);
  y += 6;
  doc.setFontSize(10);
  const latest = predictions[0];
  if (latest) {
    doc.text(`Predicted Score: ${latest.predictedScore}   Grade: ${latest.predictedGrade}   Category: ${latest.performanceCategory}`, 14, y);
    y += 6;
    doc.text(`Model: ${latest.regressionModel} / ${latest.classificationModel} (${latest.modelVersion})`, 14, y);
    y += 6;
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text("Note: predictions are estimates, not guaranteed examination results.", 14, y);
    doc.setTextColor(0);
  } else {
    doc.text("No predictions generated yet.", 14, y);
  }
  y += 10;

  doc.setFontSize(12);
  doc.text("Academic Support Status", 14, y);
  y += 6;
  doc.setFontSize(10);
  doc.text(`Category: ${support.category}`, 14, y);
  y += 6;
  if (support.indicators.length) {
    doc.text(`Indicators: ${support.indicators.join(", ")}`, 14, y);
    y += 6;
    for (const rec of support.recommendations) {
      doc.text(`- ${rec}`, 16, y);
      y += 5;
    }
  } else {
    doc.text("No risk indicators identified.", 14, y);
  }

  doc.save(`report-${student.studentId}.pdf`);
}
