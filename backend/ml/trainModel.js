// Trains every regression + classification candidate named in the spec,
// evaluates each on a held-out test split, selects the best of each type,
// and persists all of them (not just the winners) so the Model Comparison
// page has something to show for every candidate.
//
// Deliberately uses @tensorflow/tfjs (the pure-JS/CPU build), NOT
// @tensorflow/tfjs-node: tfjs-node ships a large native addon
// (a compiled libtensorflow .dll loaded as a native Node module), and this
// machine's Windows Application Control policy has already been seen to
// block freshly-installed native binaries by exact file hash (see
// [[vite8-rolldown-blocked-by-app-control]] and the scipy _slsqplib case
// from this same session). The plain JS/CPU backend sidesteps that risk
// entirely and is fast enough at this project's dataset sizes (hundreds to
// a few thousand rows).
const fs = require("fs");
const path = require("path");
const tf = require("@tensorflow/tfjs");
const { parse } = require("csv-parse/sync");
const { RandomForestRegression, RandomForestClassifier } = require("ml-random-forest");

const {
  FEATURE_COLUMNS, TARGET_COLUMN, CATEGORY_LABELS, categoryForMarks,
  loadAndCleanRows, stratifiedTrainTestSplit, fitPreprocessing, applyPreprocessing,
} = require("./preprocessing");
const decisionTree = require("./decisionTree");
const logisticRegression = require("./logisticRegression");
const { regressionMetrics, classificationMetrics } = require("./evaluateModel");
const { MODELS_DIR, MANIFEST_PATH, ensureDir, saveJSON, saveTfModel } = require("./modelStorage");

const DEFAULT_DATASET = path.join(__dirname, "datasets", "sample_student_performance.csv");

function readCSVRows(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  return parse(content, { columns: true, skip_empty_lines: true, trim: true });
}

async function trainLinearRegressionTF(Xtrain, ytrain, epochs = 120) {
  const model = tf.sequential();
  // Seeded initializers — every other candidate in this pipeline (decision
  // trees, random forests, logistic regression) is built on the same
  // `mulberry32(42)` PRNG so a given dataset always trains the same model
  // twice in a row (see preprocessing.js's header comment). This dense
  // layer's weights were the one candidate left to chance (TF.js's default
  // initializer draws from Math.random()), so re-running "Train Model" on
  // the exact same data could silently swap in a different Linear
  // Regression every time — including, once, one that extrapolated a
  // clipped 100 score for a thoroughly mediocre set of inputs.
  model.add(tf.layers.dense({
    units: 1,
    inputShape: [Xtrain[0].length],
    kernelInitializer: tf.initializers.glorotUniform({ seed: 42 }),
    biasInitializer: tf.initializers.zeros(),
  }));
  model.compile({ optimizer: tf.train.adam(0.05), loss: "meanSquaredError" });

  const xs = tf.tensor2d(Xtrain);
  const ys = tf.tensor2d(ytrain, [ytrain.length, 1]);
  await model.fit(xs, ys, { epochs, verbose: 0 });
  xs.dispose();
  ys.dispose();

  return model;
}

function predictTF(model, X) {
  const xs = tf.tensor2d(X);
  const preds = model.predict(xs).dataSync();
  xs.dispose();
  return Array.from(preds);
}

async function runTraining(datasetPath) {
  const resolvedPath = datasetPath || DEFAULT_DATASET;
  if (!fs.existsSync(resolvedPath)) {
    const err = new Error(`Dataset file not found: ${resolvedPath}`);
    err.statusCode = 404;
    throw err;
  }

  const rawRows = readCSVRows(resolvedPath);
  const { rows, duplicatesRemoved } = loadAndCleanRows(rawRows);

  const missingCols = FEATURE_COLUMNS.filter((c) => !(c in (rawRows[0] || {})));
  if (rawRows.length && missingCols.length) {
    const err = new Error(`Dataset is missing required columns: ${missingCols.join(", ")}`);
    err.statusCode = 400;
    throw err;
  }
  if (rows.length < 20) {
    const err = new Error(`Only ${rows.length} usable rows after cleaning — at least 20 are needed to train.`);
    err.statusCode = 400;
    throw err;
  }

  const { train, test } = stratifiedTrainTestSplit(rows);
  const preprocessing = fitPreprocessing(train);

  const Xtrain = applyPreprocessing(train, preprocessing);
  const Xtest = applyPreprocessing(test, preprocessing);
  const yRegTrain = train.map((r) => r[TARGET_COLUMN]);
  const yRegTest = test.map((r) => r[TARGET_COLUMN]);
  const yClfTrain = train.map((r) => categoryForMarks(r[TARGET_COLUMN]));
  const yClfTest = test.map((r) => categoryForMarks(r[TARGET_COLUMN]));
  const classIndexTrain = yClfTrain.map((label) => CATEGORY_LABELS.indexOf(label));

  const version = `v${Date.now()}`;
  const versionDir = path.join(MODELS_DIR, version);
  ensureDir(versionDir);
  // Manifest paths are stored relative to MODELS_DIR (not absolute) so
  // ml/models/latest.json stays portable across machines after a git
  // clone/pull — an absolute path baked in on the machine that trained the
  // model would point nowhere once checked out under a different drive
  // letter, username, or OS. predictModel.js resolves these back to
  // absolute paths against MODELS_DIR at load time.
  const relPath = (absolutePath) => path.relative(MODELS_DIR, absolutePath);

  const results = [];

  // ---- Regression candidates ----
  const linearModel = await trainLinearRegressionTF(Xtrain, yRegTrain);
  const linearPreds = predictTF(linearModel, Xtest);
  const linearPath = path.join(versionDir, "linear_regression.json");
  await saveTfModel(linearModel, linearPath);
  results.push({ name: "Linear Regression", type: "regression", metrics: regressionMetrics(yRegTest, linearPreds), filePath: relPath(linearPath), isSelected: false });

  const regTree = decisionTree.trainRegressionTree(Xtrain, yRegTrain, { maxDepth: 6 });
  const regTreePreds = decisionTree.predict(regTree, Xtest);
  const regTreePath = saveJSON(path.join(versionDir, "decision_tree_regressor.json"), regTree);
  results.push({ name: "Decision Tree Regressor", type: "regression", metrics: regressionMetrics(yRegTest, regTreePreds), filePath: relPath(regTreePath), isSelected: false });

  const rfRegressor = new RandomForestRegression({ nEstimators: 60, seed: 42 });
  rfRegressor.train(Xtrain, yRegTrain);
  const rfRegPreds = rfRegressor.predict(Xtest);
  const rfRegPath = saveJSON(path.join(versionDir, "random_forest_regressor.json"), rfRegressor.toJSON());
  results.push({ name: "Random Forest Regressor", type: "regression", metrics: regressionMetrics(yRegTest, rfRegPreds), filePath: relPath(rfRegPath), isSelected: false });

  // ---- Classification candidates ----
  const clfTree = decisionTree.trainClassificationTree(Xtrain, yClfTrain, { maxDepth: 6 });
  const clfTreePreds = decisionTree.predict(clfTree, Xtest);
  const clfTreePath = saveJSON(path.join(versionDir, "decision_tree_classifier.json"), clfTree);
  results.push({ name: "Decision Tree Classifier", type: "classification", metrics: classificationMetrics(yClfTest, clfTreePreds, CATEGORY_LABELS), filePath: relPath(clfTreePath), isSelected: false });

  const rfClassifier = new RandomForestClassifier({ nEstimators: 60, seed: 42 });
  rfClassifier.train(Xtrain, classIndexTrain);
  const rfClfPredsIdx = rfClassifier.predict(Xtest);
  const rfClfPreds = rfClfPredsIdx.map((i) => CATEGORY_LABELS[i]);
  const rfClfPath = saveJSON(path.join(versionDir, "random_forest_classifier.json"), rfClassifier.toJSON());
  results.push({ name: "Random Forest Classifier", type: "classification", metrics: classificationMetrics(yClfTest, rfClfPreds, CATEGORY_LABELS), filePath: relPath(rfClfPath), isSelected: false });

  const logisticModel = logisticRegression.trainMultiClass(Xtrain, yClfTrain, CATEGORY_LABELS, { epochs: 300, learningRate: 0.3 });
  const logisticPreds = logisticRegression.predict(logisticModel, Xtest);
  const logisticPath = saveJSON(path.join(versionDir, "logistic_regression.json"), logisticModel);
  results.push({ name: "Logistic Regression", type: "classification", metrics: classificationMetrics(yClfTest, logisticPreds, CATEGORY_LABELS), filePath: relPath(logisticPath), isSelected: false });

  // ---- Select the best of each type ----
  const regressionResults = results.filter((r) => r.type === "regression");
  const classificationResults = results.filter((r) => r.type === "classification");
  const bestRegression = regressionResults.reduce((a, b) => (b.metrics.r2 > a.metrics.r2 ? b : a));
  const bestClassification = classificationResults.reduce((a, b) => (b.metrics.macroF1 > a.metrics.macroF1 ? b : a));
  bestRegression.isSelected = true;
  bestClassification.isSelected = true;

  const preprocessingPath = saveJSON(path.join(versionDir, "preprocessing.json"), preprocessing);

  const manifest = {
    version,
    trainedAt: Date.now(),
    datasetPath: resolvedPath,
    rowCount: rows.length,
    duplicatesRemoved,
    preprocessingPath: relPath(preprocessingPath),
    results,
    selectedRegressionModel: bestRegression.name,
    selectedClassificationModel: bestClassification.name,
  };

  saveJSON(MANIFEST_PATH, manifest);
  return manifest;
}

module.exports = { runTraining };
