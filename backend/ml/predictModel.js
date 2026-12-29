// Loads the currently-active (most recently trained) regression +
// classification models and runs a single prediction. Re-reads
// models/latest.json on every call (negligible cost) so a freshly
// completed train() is picked up immediately, but caches the loaded
// model objects per version so repeated predictions don't re-parse/
// re-load from disk each time.
const fs = require("fs");
const path = require("path");
const tf = require("@tensorflow/tfjs");
const { RandomForestRegression, RandomForestClassifier } = require("ml-random-forest");

const { FEATURE_COLUMNS, CATEGORY_LABELS, gradeForMarks, applyPreprocessing } = require("./preprocessing");
const decisionTree = require("./decisionTree");
const logisticRegression = require("./logisticRegression");
const { MODELS_DIR, MANIFEST_PATH, loadJSON, loadTfModel } = require("./modelStorage");

// Manifest file paths are stored relative to MODELS_DIR (see trainModel.js)
// so a git clone/pull onto a different machine — different drive letter,
// username, OS, or folder — still resolves correctly. Older manifests saved
// before this fix may still hold an absolute path; honor those as-is rather
// than mangling them.
function resolveModelPath(storedPath) {
  return path.isAbsolute(storedPath) ? storedPath : path.join(MODELS_DIR, storedPath);
}

const cache = { version: null, regression: null, classification: null, preprocessing: null };

function loadManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    const err = new Error("No trained model is available yet. Train a model first.");
    err.statusCode = 400;
    throw err;
  }
  return loadJSON(MANIFEST_PATH);
}

function resultFor(manifest, type, name) {
  const result = manifest.results.find((r) => r.type === type && r.name === name);
  if (!result) throw new Error(`Could not find a saved ${type} model named '${name}'`);
  return result;
}

async function buildRegressionPredictor(name, filePath) {
  if (name === "Linear Regression") {
    const model = await loadTfModel(filePath);
    return (row) => {
      const xs = tf.tensor2d([row]);
      const value = model.predict(xs).dataSync()[0];
      xs.dispose();
      return value;
    };
  }
  if (name === "Decision Tree Regressor") {
    const tree = loadJSON(filePath);
    return (row) => decisionTree.predict(tree, [row])[0];
  }
  if (name === "Random Forest Regressor") {
    const rf = RandomForestRegression.load(loadJSON(filePath));
    return (row) => rf.predict([row])[0];
  }
  throw new Error(`Unknown regression model: ${name}`);
}

function buildClassificationPredictor(name, filePath) {
  if (name === "Decision Tree Classifier") {
    const tree = loadJSON(filePath);
    return (row) => decisionTree.predict(tree, [row])[0];
  }
  if (name === "Random Forest Classifier") {
    const rf = RandomForestClassifier.load(loadJSON(filePath));
    return (row) => CATEGORY_LABELS[rf.predict([row])[0]];
  }
  if (name === "Logistic Regression") {
    const model = loadJSON(filePath);
    return (row) => logisticRegression.predict(model, [row])[0];
  }
  throw new Error(`Unknown classification model: ${name}`);
}

async function loadActivePredictors() {
  const manifest = loadManifest();
  if (cache.version !== manifest.version) {
    const regResult = resultFor(manifest, "regression", manifest.selectedRegressionModel);
    const clfResult = resultFor(manifest, "classification", manifest.selectedClassificationModel);
    cache.regression = await buildRegressionPredictor(regResult.name, resolveModelPath(regResult.filePath));
    cache.classification = buildClassificationPredictor(clfResult.name, resolveModelPath(clfResult.filePath));
    cache.preprocessing = loadJSON(resolveModelPath(manifest.preprocessingPath));
    cache.version = manifest.version;
  }
  return { manifest, regression: cache.regression, classification: cache.classification, preprocessing: cache.preprocessing };
}

function getActiveManifest() {
  return loadManifest();
}

async function predictOne(features) {
  const missing = FEATURE_COLUMNS.filter((c) => !(c in features));
  if (missing.length) throw new Error(`Missing required features: ${missing.join(", ")}`);

  const { manifest, regression, classification, preprocessing } = await loadActivePredictors();
  const [row] = applyPreprocessing([features], preprocessing);

  let predictedScore = regression(row);
  predictedScore = Math.max(0, Math.min(100, predictedScore));
  const performanceCategory = classification(row);

  return {
    predicted_score: Math.round(predictedScore * 100) / 100,
    predicted_grade: gradeForMarks(predictedScore),
    performance_category: performanceCategory,
    regression_model: manifest.selectedRegressionModel,
    classification_model: manifest.selectedClassificationModel,
    model_version: manifest.version,
  };
}

module.exports = { predictOne, getActiveManifest };
