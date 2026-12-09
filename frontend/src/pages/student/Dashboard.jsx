import { useEffect, useState } from "react";
import { ClipboardCheck, TrendingUp, Award } from "lucide-react";
import api from "../../services/api";
import StatCard from "../../components/StatCard";
import StatusChip from "../../components/StatusChip";
import EmptyState from "../../components/EmptyState";

export default function StudentDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard/student").then((res) => setData(res.data)).catch(() => {});
  }, []);

  if (!data) return null;
  const { latestRecord, latestPrediction, support } = data;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={ClipboardCheck} label="Attendance" value={latestRecord?.attendancePercentage ?? "—"} suffix={latestRecord ? "%" : ""} color="success" />
        <StatCard icon={TrendingUp} label="Internal Marks" value={latestRecord?.internalMarks ?? "—"} color="primary" />
        <StatCard icon={Award} label="Predicted Score" value={latestPrediction?.predictedScore ?? "—"} color="secondary" />
      </div>

      <div className="card p-5">
        <p className="font-semibold text-slate-800 mb-3">Latest Prediction</p>
        {latestPrediction ? (
          <div className="flex items-center gap-4">
            <div>
              <p className="text-2xl font-bold">{latestPrediction.predictedScore} <span className="text-base font-medium text-slate-500">({latestPrediction.predictedGrade})</span></p>
              <p className="text-xs text-slate-400">Estimate only — not a guaranteed result.</p>
            </div>
            <StatusChip label={latestPrediction.performanceCategory} />
          </div>
        ) : <EmptyState message="No predictions generated yet" />}
      </div>

      {support && support.category !== "Good Progress" && (
        <div className="card p-5">
          <p className="font-semibold text-slate-800 mb-2">Academic Support</p>
          <StatusChip label={support.category} />
          {support.indicators?.length > 0 && (
            <ul className="list-disc list-inside text-sm text-slate-600 mt-3 space-y-1">
              {support.indicators.map((i) => <li key={i}>{i}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
