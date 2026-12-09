import { useEffect, useRef, useState } from "react";
import { UploadCloud, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import dayjs from "dayjs";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import ConfirmDialog from "../../components/ConfirmDialog";
import { useSnackbar } from "../../context/SnackbarContext";

export default function AdminDatasets() {
  const { show } = useSnackbar();
  const fileRef = useRef(null);
  const [datasets, setDatasets] = useState([]);
  const [preview, setPreview] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [committing, setCommitting] = useState(false);

  function load() {
    api.get("/datasets").then((res) => setDatasets(res.data.datasets)).catch(() => {});
  }
  useEffect(load, []);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const { data } = await api.post("/datasets/preview", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setPreview({ ...data, originalName: file.name });
    } catch {
      // interceptor surfaces the error
    }
    e.target.value = "";
  }

  async function handleCommit() {
    setCommitting(true);
    try {
      await api.post("/datasets/commit", { tempPath: preview.tempPath, originalName: preview.originalName, isSynthetic: true });
      show("Dataset imported");
      setPreview(null);
      load();
    } catch {
      // interceptor surfaces the error
    } finally {
      setCommitting(false);
    }
  }

  async function handleDelete() {
    await api.delete(`/datasets/${toDelete.id}`).then(() => {
      show("Dataset deleted");
      setToDelete(null);
      load();
    }).catch(() => setToDelete(null));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Datasets</h2>
        <button className="btn-primary" onClick={() => fileRef.current.click()}>
          <UploadCloud size={16} /> Upload Dataset
        </button>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFile} />
      </div>

      {preview && (
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Preview: {preview.originalName}</h3>
            <div className="text-sm text-slate-500">{preview.rowCount} rows × {preview.columnCount} columns</div>
          </div>
          {preview.missingFeatureColumns.length > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 text-amber-700 text-sm rounded-lg px-3 py-2">
              <AlertTriangle size={16} />
              Missing expected feature columns: {preview.missingFeatureColumns.join(", ")}
            </div>
          )}
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <CheckCircle2 size={16} className="text-emerald-600" />
            {preview.missingValueCount} missing values detected (will be imputed automatically during training)
          </div>
          <div className="overflow-x-auto border border-slate-100 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50">
                <tr>{preview.columns.map((c) => <th key={c} className="px-3 py-2 text-left font-semibold text-slate-500">{c}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.preview.map((row, i) => (
                  <tr key={i}>{preview.columns.map((c) => <td key={c} className="px-3 py-1.5">{String(row[c])}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-secondary" onClick={() => setPreview(null)}>Cancel</button>
            <button className="btn-primary" disabled={committing} onClick={handleCommit}>{committing ? "Importing..." : "Import Dataset"}</button>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        {datasets.length === 0 ? <EmptyState message="No datasets uploaded yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">File</th><th className="px-4 py-3 text-left">Rows</th>
                <th className="px-4 py-3 text-left">Uploaded By</th><th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Uploaded</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {datasets.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{d.originalName}</td>
                  <td className="px-4 py-3">{d.rowCount}</td>
                  <td className="px-4 py-3">{d.uploadedBy?.name}</td>
                  <td className="px-4 py-3">{d.status}</td>
                  <td className="px-4 py-3 text-slate-500">{dayjs(d.createdAt).format("DD MMM YYYY")}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-slate-400 hover:text-red-600" onClick={() => setToDelete(d)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete} title="Delete Dataset"
        message={`Delete "${toDelete?.originalName}"? This cannot be undone.`}
        onConfirm={handleDelete} onCancel={() => setToDelete(null)} confirmLabel="Delete" danger
      />
    </div>
  );
}
