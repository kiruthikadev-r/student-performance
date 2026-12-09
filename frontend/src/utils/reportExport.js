import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import dayjs from "dayjs";

// Generic Excel/PDF builders shared by every CSV-style report on the
// Reports page — all driven off the same { rows, fields } shape the backend
// already returns for ?format=json, so there's one source of truth per
// report instead of three.
export function downloadReportExcel(rows, fields, filename, title) {
  const sheet = XLSX.utils.json_to_sheet(rows, { header: fields });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, (title || "Report").slice(0, 31));
  XLSX.writeFile(workbook, filename);
}

export function downloadReportPdf(rows, fields, filename, title) {
  const doc = new jsPDF();

  doc.setFontSize(14);
  doc.text(title || "Report", 105, 15, { align: "center" });
  doc.setFontSize(9);
  doc.text(`Generated: ${dayjs().format("DD MMM YYYY, HH:mm")}`, 14, 22);

  autoTable(doc, {
    startY: 28,
    head: [fields],
    body: rows.map((r) => fields.map((f) => r[f] ?? "")),
    theme: "grid",
    headStyles: { fillColor: [205, 28, 24] },
    styles: { fontSize: 7 },
  });

  doc.save(filename);
}
