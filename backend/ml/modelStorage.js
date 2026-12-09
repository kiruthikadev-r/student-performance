const fs = require("fs");
const path = require("path");
const tf = require("@tensorflow/tfjs");

const MODELS_DIR = path.join(__dirname, "models");
const MANIFEST_PATH = path.join(MODELS_DIR, "latest.json");

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function saveJSON(filePath, obj) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(obj));
  return filePath;
}

function loadJSON(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

// @tensorflow/tfjs (the pure-JS build, deliberately used instead of
// @tensorflow/tfjs-node — see trainModel.js header comment) has no
// Node filesystem IOHandler built in, since that normally comes from
// tfjs-node's native bindings. tf.io.withSaveHandler lets us capture the
// raw ModelArtifacts instead and persist them by hand as one JSON file
// (weight bytes base64-encoded), with a matching custom load handler below.
async function saveTfModel(model, filePath) {
  let captured = null;
  const handler = tf.io.withSaveHandler(async (artifacts) => {
    captured = artifacts;
    return { modelArtifactsInfo: { dateSaved: new Date(), modelTopologyType: "JSON" } };
  });
  await model.save(handler);

  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify({
    modelTopology: captured.modelTopology,
    weightSpecs: captured.weightSpecs,
    weightDataBase64: Buffer.from(captured.weightData).toString("base64"),
  }));
  return filePath;
}

async function loadTfModel(filePath) {
  const saved = loadJSON(filePath);
  const weightData = Buffer.from(saved.weightDataBase64, "base64").buffer;

  const handler = {
    load: async () => ({
      modelTopology: saved.modelTopology,
      weightSpecs: saved.weightSpecs,
      weightData,
    }),
  };
  return tf.loadLayersModel(handler);
}

module.exports = { MODELS_DIR, MANIFEST_PATH, ensureDir, saveJSON, loadJSON, saveTfModel, loadTfModel };
