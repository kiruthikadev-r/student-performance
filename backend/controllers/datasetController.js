const fs = require("fs");
const path = require("path");
const catchAsync = require("../utils/catchAsync");
const Dataset = require("../models/Dataset");
const { parseSheet } = require("../utils/sheetParser");
const { FEATURE_FIELDS } = require("../utils/datasetExport");
const { logAction } = require("../utils/audit");

const ML_DATASETS_DIR = path.join(__dirname, "..", "ml", "datasets", "uploads");

function analyzeRows(rows) {
  const columns = rows.length ? Object.keys(rows[0]) : [];
  let missing = 0;
  for (const row of rows) {
    for (const col of columns) {
      if (row[col] === "" || row[col] === undefined || row[col] === null) missing++;
    }
  }
  return { columns, missing };
}

const listDatasets = catchAsync(async (req, res) => {
  const datasets = await Dataset.find().populate("uploadedBy", "name email").sort({ createdAt: -1 });
  res.json({ datasets });
});

const previewDataset = catchAsync(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const rows = parseSheet(req.file.path);
  const { columns, missing } = analyzeRows(rows);
  const missingFeatureColumns = FEATURE_FIELDS.filter((f) => !columns.includes(f));

  res.json({
    tempPath: req.file.path,
    originalName: req.file.originalname,
    rowCount: rows.length,
    columnCount: columns.length,
    columns,
    missingValueCount: missing,
    missingFeatureColumns,
    preview: rows.slice(0, 10),
  });
});

const commitDataset = catchAsync(async (req, res) => {
  const { tempPath, originalName, isSynthetic, notes } = req.body;
  if (!tempPath || !fs.existsSync(tempPath)) {
    return res.status(400).json({ message: "Uploaded file expired, please re-upload" });
  }

  const rows = parseSheet(tempPath);
  const { columns, missing } = analyzeRows(rows);

  if (!fs.existsSync(ML_DATASETS_DIR)) fs.mkdirSync(ML_DATASETS_DIR, { recursive: true });
  const finalPath = path.join(ML_DATASETS_DIR, `${Date.now()}-${path.basename(originalName || "dataset.csv")}`);
  fs.copyFileSync(tempPath, finalPath);
  fs.unlink(tempPath, () => {});

  const dataset = await Dataset.create({
    originalName: originalName || path.basename(tempPath),
    storedPath: finalPath,
    rowCount: rows.length,
    columnCount: columns.length,
    columns,
    missingValueCount: missing,
    uploadedBy: req.user._id,
    isSynthetic: isSynthetic !== false,
    notes: notes || "",
  });

  await logAction(req, "upload-dataset", { id: dataset._id, rowCount: rows.length });
  res.status(201).json({ dataset });
});

const deleteDataset = catchAsync(async (req, res) => {
  const dataset = await Dataset.findByIdAndDelete(req.params.id);
  if (!dataset) return res.status(404).json({ message: "Dataset not found" });
  fs.unlink(dataset.storedPath, () => {});
  await logAction(req, "delete-dataset", { id: dataset._id });
  res.json({ message: "Dataset deleted" });
});

module.exports = { listDatasets, previewDataset, commitDataset, deleteDataset };
