import { useEffect, useState } from "react";
import dayjs from "dayjs";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

export default function StudentPredictions() {
  const [predictions, setPredictions] = useState([]);

  useEffect(() => {
    api.get("/students/me").then((res) => {
      api.get(`/predictions/student/${res.data.student.id}`).then((r) => setPredictions(r.data.predictions)).catch(() => {});
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">My Predictions</h2>
      <div className="card overflow-x-auto">
        {predictions.length === 0 ? <EmptyState message="No predictions generated yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr><th className="px-4 py-3 text-left">Score</th><th className="px-4 py-3 text-left">Grade</th><th className="px-4 py-3 text-left">Category</th><th className="px-4 py-3 text-left">Date</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {predictions.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{p.predictedScore}</td>
                  <td className="px-4 py-3">{p.predictedGrade}</td>
                  <td className="px-4 py-3"><StatusChip label={p.performanceCategory} /></td>
                  <td className="px-4 py-3 text-slate-500">{dayjs(p.createdAt).format("DD MMM YYYY, HH:mm")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-slate-400 italic">Predictions are statistical estimates and are not guaranteed examination results.</p>
    </div>
  );
}
