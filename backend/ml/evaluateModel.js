// Regression + classification evaluation metrics, computed on a held-out
// TEST split only (never training accuracy) per the spec's explicit
// "Do not use training accuracy as the final model evaluation result".

function regressionMetrics(yTrue, yPred) {
  const n = yTrue.length;
  const errors = yTrue.map((y, i) => y - yPred[i]);
  const mae = errors.reduce((a, e) => a + Math.abs(e), 0) / n;
  const mse = errors.reduce((a, e) => a + e * e, 0) / n;
  const rmse = Math.sqrt(mse);

  const meanY = yTrue.reduce((a, b) => a + b, 0) / n;
  const ssTot = yTrue.reduce((a, y) => a + (y - meanY) ** 2, 0);
  const ssRes = errors.reduce((a, e) => a + e * e, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  return { mae, mse, rmse, r2 };
}

function classificationMetrics(yTrue, yPred, labels) {
  const n = yTrue.length;
  const correct = yTrue.filter((y, i) => y === yPred[i]).length;
  const accuracy = correct / n;

  const perClass = labels.map((label) => {
    let tp = 0, fp = 0, fn = 0;
    for (let i = 0; i < n; i++) {
      if (yPred[i] === label && yTrue[i] === label) tp++;
      else if (yPred[i] === label && yTrue[i] !== label) fp++;
      else if (yPred[i] !== label && yTrue[i] === label) fn++;
    }
    const support = yTrue.filter((y) => y === label).length;
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    return { label, precision, recall, f1, support };
  });

  const totalSupport = perClass.reduce((a, c) => a + c.support, 0) || 1;
  const weighted = (key) => perClass.reduce((a, c) => a + c[key] * c.support, 0) / totalSupport;
  // Unweighted mean across classes — unlike the support-weighted f1 above,
  // this can't be driven up just by nailing the majority class while never
  // predicting the rarer ones (a classifier that always guesses "Average"
  // scores well on weighted f1 when most rows are "Average", but scores
  // near-zero here since it gets 0 recall on every other class). Used for
  // model selection instead of weighted f1 for exactly that reason.
  const presentClasses = perClass.filter((c) => c.support > 0);
  const macroF1 = presentClasses.length ? presentClasses.reduce((a, c) => a + c.f1, 0) / presentClasses.length : 0;

  const confusionMatrix = labels.map((trueLabel) =>
    labels.map((predLabel) => yTrue.filter((y, i) => y === trueLabel && yPred[i] === predLabel).length)
  );

  return {
    accuracy,
    precision: weighted("precision"),
    recall: weighted("recall"),
    f1: weighted("f1"),
    macroF1,
    confusionMatrix,
    labels,
  };
}

module.exports = { regressionMetrics, classificationMetrics };
