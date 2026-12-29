import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { BrainCog, PlayCircle } from "lucide-react";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";
import { useSnackbar } from "../../context/SnackbarContext";

export default function AdminMLModels() {
  const { show } = useSnackbar();
  const [runs, setRuns] = useState([]);
  const [datasets, setDatasets] = useState([]);
  const [datasetId, setDatasetId] = useState("");
  const [training, setTraining] = useState(false);

  function load() {
    api.get("/ml/runs").then((res) => setRuns(res.data.runs)).catch(() => {});
    api.get("/datasets").then((res) => setDatasets(res.data.datasets)).catch(() => {});
  }
  useEffect(load, []);

  async function handleTrain() {
    setTraining(true);
    try {
      await api.post("/ml/train", datasetId ? { datasetId } : {});
      show("Model trained successfully");
      load();
    } catch {
      // interceptor surfaces the error
    } finally {
      setTraining(false);
    }
  }

  const activeRun = runs.find((r) => r.isActive);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Machine Learning Models</h2>
      </div>

      <div className="card p-5 space-y-3">
        <div className="flex items-center gap-2"><BrainCog size={18} className="text-brand-600" /><h3 className="font-semibold">Train a New Model</h3></div>
        <p className="text-sm text-slate-500">
          Train on an uploaded dataset, or leave blank to train on the institution's own completed academic records
          (at least 20 finalized records are required).
        </p>
        <div className="flex flex-wrap gap-3 items-center">
          <select className="input w-auto min-w-[240px]" value={datasetId} onChange={(e) => setDatasetId(e.target.value)}>
            <option value="">Use completed academic records</option>
            {datasets.map((d) => <option key={d.id} value={d.id}>{d.originalName} ({d.rowCount} rows)</option>)}
          </select>
          <button className="btn-primary" disabled={training} onClick={handleTrain}>
            <PlayCircle size={16} /> {training ? "Training... this may take a moment" : "Train Model"}
          </button>
        </div>
      </div>

      {activeRun && (
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-3">Active Model — {activeRun.version}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm">
            <div className="bg-slate-50 rounded-lg p-3">Selected Regression: <span className="font-semibold">{activeRun.selectedRegressionModel}</span></div>
            <div className="bg-slate-50 rounded-lg p-3">Selected Classification: <span className="font-semibold">{activeRun.selectedClassificationModel}</span></div>
          </div>
          <ModelComparisonTable results={activeRun.results} />
        </div>
      )}

      <div className="card overflow-x-auto">
        {runs.length === 0 ? <EmptyState message="No models trained yet" icon={BrainCog} /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Version</th><th className="px-4 py-3 text-left">Rows</th>
                <th className="px-4 py-3 text-left">Regression</th><th className="px-4 py-3 text-left">Classification</th>
                <th className="px-4 py-3 text-left">Trained</th><th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runs.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{r.version}</td>
                  <td className="px-4 py-3">{r.datasetRowCount}</td>
                  <td className="px-4 py-3">{r.selectedRegressionModel}</td>
                  <td className="px-4 py-3">{r.selectedClassificationModel}</td>
                  <td className="px-4 py-3 text-slate-500">{dayjs(r.createdAt).format("DD MMM YYYY, HH:mm")}</td>
                  <td className="px-4 py-3">{r.isActive ? <StatusChip label="Active" /> : <StatusChip label="Inactive" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function ModelComparisonTable({ results }) {
  const regression = results.filter((r) => r.type === "regression");
  const classification = results.filter((r) => r.type === "classification");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div className="overflow-x-auto">
        <p className="text-sm font-semibold text-slate-600 mb-2">Regression Models (lower MAE/RMSE, higher R² is better)</p>
        <table className="min-w-full text-xs border border-slate-100 rounded-lg overflow-hidden">
          <thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-left">Model</th><th className="px-3 py-2 text-left">MAE</th>
            <th className="px-3 py-2 text-left">RMSE</th><th className="px-3 py-2 text-left">R²</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {regression.map((r) => (
              <tr key={r.name} className={r.isSelected ? "bg-emerald-50 font-semibold" : ""}>
                <td className="px-3 py-2">{r.name}{r.isSelected && " ★"}</td>
                <td className="px-3 py-2">{r.metrics.mae.toFixed(2)}</td>
                <td className="px-3 py-2">{r.metrics.rmse.toFixed(2)}</td>
                <td className="px-3 py-2">{r.metrics.r2.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto">
        <p className="text-sm font-semibold text-slate-600 mb-2">Classification Models</p>
        <table className="min-w-full text-xs border border-slate-100 rounded-lg overflow-hidden">
          <thead className="bg-slate-50"><tr>
            <th className="px-3 py-2 text-left">Model</th><th className="px-3 py-2 text-left">Accuracy</th>
            <th className="px-3 py-2 text-left">Precision</th><th className="px-3 py-2 text-left">Recall</th><th className="px-3 py-2 text-left">F1</th>
            <th className="px-3 py-2 text-left">Macro F1</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {classification.map((r) => (
              <tr key={r.name} className={r.isSelected ? "bg-emerald-50 font-semibold" : ""}>
                <td className="px-3 py-2">{r.name}{r.isSelected && " ★"}</td>
                <td className="px-3 py-2">{(r.metrics.accuracy * 100).toFixed(1)}%</td>
                <td className="px-3 py-2">{(r.metrics.precision * 100).toFixed(1)}%</td>
                <td className="px-3 py-2">{(r.metrics.recall * 100).toFixed(1)}%</td>
                <td className="px-3 py-2">{(r.metrics.f1 * 100).toFixed(1)}%</td>
                <td className="px-3 py-2">{((r.metrics.macroF1 ?? 0) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-slate-400 mt-2">
          ★ marks the selected model — chosen by Macro F1 (averaged evenly across every category) rather than
          the weighted F1 column, so a model can't win just by always guessing the most common category.
        </p>
      </div>
    </div>
  );
}
