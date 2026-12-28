// Shared preprocessing pipeline + label derivation for the pure-JavaScript
// ML pipeline. Used by both trainModel.js and predictModel.js so
// training-time and prediction-time logic can never drift apart — the same
// impute/scale statistics computed on the TRAIN split are serialized into
// the model manifest and reused as-is at prediction time (spec's explicit
// "prevent data leakage" + "consistent preprocessing" requirements).
const ss = require("simple-statistics");

const FEATURE_COLUMNS = [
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
const TARGET_COLUMN = "finalExamMarks";

const CATEGORY_BOUNDS = [
  { min: 85, max: 101, label: "Excellent" },
  { min: 70, max: 85, label: "Good" },
  { min: 50, max: 70, label: "Average" },
  { min: 0, max: 50, label: "Needs Improvement" },
];
const CATEGORY_LABELS = CATEGORY_BOUNDS.map((b) => b.label).reverse(); // ["Needs Improvement", ..., "Excellent"]

function categoryForMarks(marks) {
  for (const { min, max, label } of CATEGORY_BOUNDS) {
    if (marks >= min && marks < max) return label;
  }
  return "Needs Improvement";
}

function gradeForMarks(marks) {
  if (marks >= 90) return "A+";
  if (marks >= 80) return "A";
  if (marks >= 70) return "B";
  if (marks >= 60) return "C";
  if (marks >= 50) return "D";
  return "F";
}

// Deterministic PRNG (mulberry32) so a given dataset always produces the
// same train/test split — reproducible runs, not true randomness.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadAndCleanRows(rawRows) {
  const seen = new Set();
  let duplicatesRemoved = 0;
  const rows = [];

  for (const raw of rawRows) {
    const key = JSON.stringify(raw);
    if (seen.has(key)) {
      duplicatesRemoved++;
      continue;
    }
    seen.add(key);

    const target = Number(raw[TARGET_COLUMN]);
    if (!Number.isFinite(target)) continue; // no label to train on

    const row = { [TARGET_COLUMN]: target };
    for (const col of FEATURE_COLUMNS) {
      const value = Number(raw[col]);
      row[col] = Number.isFinite(value) ? value : null; // null = missing, imputed later
    }
    rows.push(row);
  }

  return { rows, duplicatesRemoved };
}

function shuffle(rows, rng) {
  const shuffled = [...rows];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function trainTestSplit(rows, testRatio = 0.2, seed = 42) {
  const rng = mulberry32(seed);
  const shuffled = shuffle(rows, rng);
  const testSize = Math.max(1, Math.round(shuffled.length * testRatio));
  return { train: shuffled.slice(0, -testSize), test: shuffled.slice(-testSize) };
}

// Same split, but stratified by performance category (derived from the
// target column) so a rare class can't end up absent from either split by
// chance — a plain random split once left the "Excellent" category with
// zero examples in a 240-row test set, which meant no classifier candidate
// ever got to learn, or get evaluated on, what an excellent student's
// inputs look like.
function stratifiedTrainTestSplit(rows, testRatio = 0.2, seed = 42) {
  const rng = mulberry32(seed);
  const groups = new Map();
  for (const row of rows) {
    const label = categoryForMarks(row[TARGET_COLUMN]);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  }

  const train = [];
  const test = [];
  for (const groupRows of groups.values()) {
    const shuffled = shuffle(groupRows, rng);
    const testSize = Math.max(1, Math.round(shuffled.length * testRatio));
    test.push(...shuffled.slice(-testSize));
    train.push(...shuffled.slice(0, -testSize));
  }

  return { train: shuffle(train, rng), test: shuffle(test, rng) };
}

// Median imputation + z-score scaling stats, computed on the TRAIN split
// only. Returned object is plain JSON so it can be dropped straight into
// the model manifest and reloaded unchanged for prediction.
function fitPreprocessing(trainRows) {
  const stats = {};
  for (const col of FEATURE_COLUMNS) {
    const values = trainRows.map((r) => r[col]).filter((v) => v !== null);
    const median = ss.median(values);
    const imputed = trainRows.map((r) => (r[col] === null ? median : r[col]));
    stats[col] = {
      median,
      mean: ss.mean(imputed),
      std: ss.standardDeviation(imputed) || 1, // guard against a constant column
    };
  }
  return stats;
}

function applyPreprocessing(rows, stats) {
  return rows.map((row) =>
    FEATURE_COLUMNS.map((col) => {
      const raw = row[col] === null || row[col] === undefined ? stats[col].median : row[col];
      return (raw - stats[col].mean) / stats[col].std;
    })
  );
}

module.exports = {
  FEATURE_COLUMNS,
  TARGET_COLUMN,
  CATEGORY_LABELS,
  categoryForMarks,
  gradeForMarks,
  loadAndCleanRows,
  trainTestSplit,
  stratifiedTrainTestSplit,
  fitPreprocessing,
  applyPreprocessing,
};
