// Generates datasets/sample_student_performance.csv — a SYNTHETIC
// demonstration dataset for this project (spec section 7).
//
// IMPORTANT: this is clearly-labeled synthetic data for demonstrating the
// ML pipeline, NOT real institutional student records. Final exam marks
// come from a deliberately-correlated formula plus noise, so the models
// have something real to learn from, instead of pure random numbers a
// model could never generalize from.
const fs = require("fs");
const path = require("path");

const N_ROWS = 1200;
const SEED = 42;

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box-Muller transform for normally-distributed synthetic samples.
function makeGaussian(rng) {
  return function (mean, std) {
    const u1 = Math.max(rng(), 1e-9);
    const u2 = rng();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + z * std;
  };
}

function clip(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function generate(n = N_ROWS, seed = SEED) {
  const rng = mulberry32(seed);
  const gaussian = makeGaussian(rng);
  const rows = [];

  for (let i = 0; i < n; i++) {
    const attendance = clip(gaussian(80, 12), 35, 100);
    const previousSemesterMarks = clip(gaussian(68, 14), 20, 100);
    const internalMarks = clip(gaussian(65, 15), 15, 100);
    const assignmentCompletion = clip(gaussian(78, 16), 20, 100);
    const assignmentMarks = clip(gaussian(70, 14), 15, 100);
    const studyHours = clip(gaussian(3, 1.5), 0, 10);
    const classParticipation = clip(gaussian(6, 2), 0, 10);
    const previousExamScore = clip(gaussian(66, 15), 15, 100);
    const practicalMarks = clip(gaussian(72, 13), 20, 100);

    // A first pass just added more noise here to widen the category spread,
    // which backfired: it also drowned out the real attendance/marks signal
    // (regression R^2 dropped, classifiers got worse at every class, not just
    // the rare ones). The fix is to stretch the deterministic weighted-sum
    // signal itself around its natural mean (BASE_MEAN, the theoretical mean
    // of `base` given the feature distributions above) instead — this widens
    // how far final marks spread out (so maxing every input plausibly reaches
    // "Excellent", >=85, and a genuinely weak student reaches "Needs
    // Improvement", <50) while keeping noise modest, so the signal-to-noise
    // ratio — and therefore how learnable the relationship is — stays strong.
    const base =
      0.2 * attendance +
      0.18 * internalMarks +
      0.12 * assignmentCompletion +
      0.1 * assignmentMarks +
      0.08 * (studyHours * 10) +
      0.07 * (classParticipation * 10) +
      0.13 * previousExamScore +
      0.12 * practicalMarks;
    const BASE_MEAN = 67.88;
    const STRETCH = 1.8;
    const TARGET_MEAN = 68;
    const noise = gaussian(0, 6);

    let finalExamMarks = TARGET_MEAN + STRETCH * (base - BASE_MEAN) + noise;
    finalExamMarks = clip(finalExamMarks, 0, 100);

    const row = {
      attendancePercentage: attendance,
      previousSemesterMarks,
      internalMarks,
      assignmentCompletion,
      assignmentMarks,
      studyHours,
      classParticipation,
      previousExamScore,
      practicalMarks,
      finalExamMarks,
    };

    // A small number of genuinely missing values so the imputation step
    // has something real to do.
    for (const key of Object.keys(row)) {
      if (key !== "finalExamMarks" && rng() < 0.01) row[key] = "";
      else if (typeof row[key] === "number") row[key] = Math.round(row[key] * 100) / 100;
    }

    rows.push(row);
  }

  return rows;
}

function toCSV(rows) {
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) lines.push(headers.map((h) => row[h]).join(","));
  return lines.join("\n");
}

if (require.main === module) {
  const rows = generate();
  const outDir = path.join(__dirname, "datasets");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "sample_student_performance.csv");
  fs.writeFileSync(outPath, toCSV(rows));
  console.log(`Wrote ${rows.length} synthetic rows to ${outPath}`);
}

module.exports = { generate, toCSV };
