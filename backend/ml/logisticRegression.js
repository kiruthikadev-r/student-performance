// One-vs-rest multi-class logistic regression trained with batch gradient
// descent, implemented directly on top of mathjs (no npm package ships a
// ready-made JS logistic regression classifier that fits this project's
// needs, so this is a genuine small implementation rather than a stub).
const math = require("mathjs");

function sigmoid(z) {
  return z.map((v) => 1 / (1 + Math.exp(-v)));
}

function matVecMultiply(matrix, vector) {
  // matrix: number[][] (nSamples x nFeatures), vector: number[] (nFeatures)
  return math.multiply(matrix, vector).valueOf();
}

function transposeMatVec(matrix, vector) {
  // matrix^T * vector -> length nFeatures, used for the gradient w.r.t. weights
  return math.multiply(math.transpose(matrix), vector).valueOf();
}

function trainBinary(X, yBinary, { epochs = 300, learningRate = 0.1 } = {}) {
  const nSamples = X.length;
  const nFeatures = X[0].length;
  let weights = new Array(nFeatures).fill(0);
  let bias = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const linear = matVecMultiply(X, weights).map((v) => v + bias);
    const preds = sigmoid(linear);
    const errors = preds.map((p, i) => p - yBinary[i]);

    const gradWeights = transposeMatVec(X, errors).map((v) => v / nSamples);
    const gradBias = errors.reduce((a, b) => a + b, 0) / nSamples;

    weights = weights.map((w, i) => w - learningRate * gradWeights[i]);
    bias -= learningRate * gradBias;
  }

  return { weights, bias };
}

// Trains one binary classifier per class (one-vs-rest) and returns a model
// object that stores every class's weights/bias plus the class label order.
function trainMultiClass(X, yLabels, classLabels, opts = {}) {
  const classifiers = classLabels.map((label) => {
    const yBinary = yLabels.map((l) => (l === label ? 1 : 0));
    return { label, ...trainBinary(X, yBinary, opts) };
  });
  return { classifiers, classLabels };
}

function scoreOne(classifier, features) {
  const z = features.reduce((sum, x, i) => sum + x * classifier.weights[i], classifier.bias);
  return 1 / (1 + Math.exp(-z));
}

function predictOne(model, features) {
  let best = null;
  for (const classifier of model.classifiers) {
    const score = scoreOne(classifier, features);
    if (!best || score > best.score) best = { label: classifier.label, score };
  }
  return best.label;
}

function predict(model, X) {
  return X.map((row) => predictOne(model, row));
}

module.exports = { trainMultiClass, predict };
