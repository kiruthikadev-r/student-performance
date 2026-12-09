// A small CART (Classification And Regression Tree) implementation in
// plain JavaScript — there is no single well-maintained npm package for
// this, so both variants are implemented here directly (recursive binary
// splitting), rather than reached for a half-fitting dependency.
//
// Trees are plain JSON objects ({featureIndex, threshold, left, right} or
// {leaf: true, value/label}), so they serialize with JSON.stringify/parse
// with no custom (de)serialization code needed.

function variance(values) {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
}

function gini(labels) {
  const counts = {};
  for (const l of labels) counts[l] = (counts[l] || 0) + 1;
  let impurity = 1;
  for (const c of Object.values(counts)) {
    const p = c / labels.length;
    impurity -= p * p;
  }
  return impurity;
}

function majorityLabel(labels) {
  const counts = {};
  for (const l of labels) counts[l] = (counts[l] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

function bestSplit(X, y, { criterion, minSamplesSplit }) {
  const nSamples = X.length;
  const nFeatures = X[0].length;
  if (nSamples < minSamplesSplit) return null;

  const parentImpurity = criterion === "variance" ? variance(y) : gini(y);
  let best = null;

  for (let f = 0; f < nFeatures; f++) {
    const candidateValues = [...new Set(X.map((row) => row[f]))].sort((a, b) => a - b);
    for (let i = 0; i < candidateValues.length - 1; i++) {
      const threshold = (candidateValues[i] + candidateValues[i + 1]) / 2;
      const leftY = [];
      const rightY = [];
      for (let r = 0; r < nSamples; r++) {
        (X[r][f] <= threshold ? leftY : rightY).push(y[r]);
      }
      if (leftY.length === 0 || rightY.length === 0) continue;

      const leftImpurity = criterion === "variance" ? variance(leftY) : gini(leftY);
      const rightImpurity = criterion === "variance" ? variance(rightY) : gini(rightY);
      const weighted = (leftY.length * leftImpurity + rightY.length * rightImpurity) / nSamples;
      const gain = parentImpurity - weighted;

      if (!best || gain > best.gain) {
        best = { gain, featureIndex: f, threshold };
      }
    }
  }

  return best && best.gain > 1e-9 ? best : null;
}

function buildTree(X, y, { criterion, maxDepth, minSamplesSplit }, depth = 0) {
  const isLeaf = depth >= maxDepth || X.length < minSamplesSplit || new Set(y).size === 1;
  if (!isLeaf) {
    const split = bestSplit(X, y, { criterion, minSamplesSplit });
    if (split) {
      const leftX = [], leftY = [], rightX = [], rightY = [];
      for (let r = 0; r < X.length; r++) {
        if (X[r][split.featureIndex] <= split.threshold) {
          leftX.push(X[r]); leftY.push(y[r]);
        } else {
          rightX.push(X[r]); rightY.push(y[r]);
        }
      }
      return {
        featureIndex: split.featureIndex,
        threshold: split.threshold,
        left: buildTree(leftX, leftY, { criterion, maxDepth, minSamplesSplit }, depth + 1),
        right: buildTree(rightX, rightY, { criterion, maxDepth, minSamplesSplit }, depth + 1),
      };
    }
  }

  return criterion === "variance"
    ? { leaf: true, value: y.reduce((a, b) => a + b, 0) / y.length }
    : { leaf: true, label: majorityLabel(y) };
}

function predictOne(node, features) {
  if (node.leaf) return node.value !== undefined ? node.value : node.label;
  return features[node.featureIndex] <= node.threshold
    ? predictOne(node.left, features)
    : predictOne(node.right, features);
}

function trainRegressionTree(X, y, opts = {}) {
  return buildTree(X, y, { criterion: "variance", maxDepth: opts.maxDepth ?? 6, minSamplesSplit: opts.minSamplesSplit ?? 5 });
}

function trainClassificationTree(X, y, opts = {}) {
  return buildTree(X, y, { criterion: "gini", maxDepth: opts.maxDepth ?? 6, minSamplesSplit: opts.minSamplesSplit ?? 5 });
}

function predict(tree, X) {
  return X.map((row) => predictOne(tree, row));
}

module.exports = { trainRegressionTree, trainClassificationTree, predict };
