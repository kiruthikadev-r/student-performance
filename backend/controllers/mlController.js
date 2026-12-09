const catchAsync = require("../utils/catchAsync");
const MLModel = require("../models/MLModel");
const Dataset = require("../models/Dataset");
const AcademicRecord = require("../models/AcademicRecord");
const { runTraining } = require("../ml/trainModel");
const { exportAcademicRecordsToCSV } = require("../utils/datasetExport");
const { logAction } = require("../utils/audit");

const listModelRuns = catchAsync(async (req, res) => {
  const runs = await MLModel.find().sort({ createdAt: -1 }).limit(20);
  res.json({ runs });
});

const getActiveModel = catchAsync(async (req, res) => {
  const active = await MLModel.findOne({ isActive: true }).sort({ createdAt: -1 });
  res.json({ active });
});

// Trains on either an uploaded Dataset (section 7/8) or, when no datasetId
// is given, on the institution's own completed AcademicRecords
// (exportAcademicRecordsToCSV) — see that util's comment for why these two
// paths are kept separate instead of merged into one.
const trainModel = catchAsync(async (req, res) => {
  const { datasetId } = req.body;
  let datasetPath;
  let rowCount = 0;

  if (datasetId) {
    const dataset = await Dataset.findById(datasetId);
    if (!dataset) return res.status(404).json({ message: "Dataset not found" });
    datasetPath = dataset.storedPath;
    rowCount = dataset.rowCount;
    dataset.status = "Used for Training";
    await dataset.save();
  } else {
    const exported = await exportAcademicRecordsToCSV(AcademicRecord);
    if (exported.rowCount < 20) {
      return res.status(400).json({
        message: `Only ${exported.rowCount} completed academic records available — at least 20 are needed to train a meaningful model. Upload a dataset instead, or finalize more semesters.`,
      });
    }
    datasetPath = exported.filePath;
    rowCount = exported.rowCount;
  }

  const result = await runTraining(datasetPath);

  await MLModel.updateMany({ isActive: true }, { isActive: false });
  const run = await MLModel.create({
    version: result.version,
    datasetRowCount: rowCount,
    results: result.results,
    selectedRegressionModel: result.selectedRegressionModel,
    selectedClassificationModel: result.selectedClassificationModel,
    isActive: true,
    trainedBy: req.user._id,
  });

  await logAction(req, "train-ml-model", { version: run.version, rowCount });
  res.status(201).json({ run });
});

module.exports = { listModelRuns, getActiveModel, trainModel };
