const fs = require("fs");
const path = require("path");
const XLSX = require("xlsx");
const { parse } = require("csv-parse/sync");

// Parses a CSV or Excel file into an array of plain row objects keyed by
// header. Shared by the Academic Records upload and the ML Dataset upload,
// since both accept the same file types (spec sections 6 and 7).
function parseSheet(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".csv") {
    const content = fs.readFileSync(filePath, "utf8");
    return parse(content, { columns: true, skip_empty_lines: true, trim: true });
  }
  const workbook = XLSX.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

module.exports = { parseSheet };
