import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { Link } from "react-router-dom";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

export default function AdminPredictions() {
  const [predictions, setPredictions] = useState([]);

  useEffect(() => {
    api.get("/predictions/recent").then((res) => setPredictions(res.data.predictions)).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Recent Predictions</h2>
      <div className="card overflow-x-auto">
        {predictions.length === 0 ? <EmptyState message="No predictions generated yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Student</th><th className="px-4 py-3 text-left">Score</th>
                <th className="px-4 py-3 text-left">Grade</th><th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Model</th><th className="px-4 py-3 text-left">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {predictions.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/admin/students/${p.student?.id}`} className="text-brand-600 font-medium hover:underline">{p.student?.user?.name}</Link>
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.predictedScore}</td>
                  <td className="px-4 py-3">{p.predictedGrade}</td>
                  <td className="px-4 py-3"><StatusChip label={p.performanceCategory} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500">{p.regressionModel} / {p.classificationModel}</td>
                  <td className="px-4 py-3 text-slate-500">{dayjs(p.createdAt).format("DD MMM, HH:mm")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
