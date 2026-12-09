import { useRef, useState } from "react";
import { UploadCloud, Download, CheckCircle2, XCircle } from "lucide-react";
import api from "../../services/api";
import { useSnackbar } from "../../context/SnackbarContext";

export default function UploadRecords() {
  const { show } = useSnackbar();
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [committing, setCommitting] = useState(false);

  async function handleDownloadTemplate() {
    const res = await api.get("/academic-records/template", { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = "academic-records-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    try {
      const { data } = await api.post("/academic-records/upload/preview", formData, { headers: { "Content-Type": "multipart/form-data" } });
      setPreview(data);
    } catch {
      // interceptor surfaces the error
    }
    e.target.value = "";
  }

  async function handleCommit() {
    setCommitting(true);
    try {
      const rows = preview.results.filter((r) => r.valid).map((r) => ({ studentKey: r.studentKey, data: r.data }));
      const { data } = await api.post("/academic-records/upload/commit", { rows });
      show(`${data.committed} record(s) imported${data.failed ? `, ${data.failed} failed` : ""}`);
      setPreview(null);
    } catch {
      // interceptor surfaces the error
    } finally {
      setCommitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Upload Academic Records</h2>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={handleDownloadTemplate}><Download size={16} /> Sample Template</button>
          <button className="btn-primary" onClick={() => fileRef.current.click()}><UploadCloud size={16} /> Upload CSV / Excel</button>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFile} />
        </div>
      </div>

      {preview && (
        <div className="card p-5 space-y-3">
          <div className="flex gap-4 text-sm">
            <span>Total rows: <b>{preview.totalRows}</b></span>
            <span className="text-emerald-600">Valid: <b>{preview.validCount}</b></span>
            <span className="text-red-600">Invalid: <b>{preview.invalidCount}</b></span>
          </div>
          <div className="overflow-x-auto max-h-96 border border-slate-100 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-slate-50 sticky top-0">
                <tr><th className="px-3 py-2 text-left">Row</th><th className="px-3 py-2 text-left">Student</th><th className="px-3 py-2 text-left">Status</th><th className="px-3 py-2 text-left">Details</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {preview.results.map((r) => (
                  <tr key={r.row}>
                    <td className="px-3 py-1.5">{r.row}</td>
                    <td className="px-3 py-1.5">{r.studentName || r.studentKey}</td>
                    <td className="px-3 py-1.5">
                      {r.valid ? <CheckCircle2 size={14} className="text-emerald-600 inline" /> : <XCircle size={14} className="text-red-600 inline" />}
                    </td>
                    <td className="px-3 py-1.5 text-red-500">{r.errors.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-2">
            <button className="btn-secondary" onClick={() => setPreview(null)}>Cancel</button>
            <button className="btn-primary" disabled={committing || preview.validCount === 0} onClick={handleCommit}>
              {committing ? "Importing..." : `Import ${preview.validCount} Valid Row(s)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
