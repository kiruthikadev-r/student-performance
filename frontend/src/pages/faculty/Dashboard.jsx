import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, ClipboardCheck, AlertTriangle, FileCheck } from "lucide-react";
import api from "../../services/api";
import StatCard from "../../components/StatCard";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

export default function FacultyDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard/faculty").then((res) => setData(res.data)).catch(() => {});
  }, []);

  if (!data) return null;
  const { stats, recentPredictions } = data;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Users} label="My Students" value={stats.totalStudents} color="primary" />
        <StatCard icon={ClipboardCheck} label="Avg Attendance" value={stats.averageAttendance} suffix="%" color="success" />
        <StatCard icon={AlertTriangle} label="At Academic Risk" value={stats.studentsAtRisk} color="error" />
        <StatCard icon={FileCheck} label="Records Entered" value={stats.recordsEntered} color="secondary" />
      </div>

      <div className="card p-5">
        <p className="font-semibold text-slate-800 mb-3">Recent Predictions</p>
        {recentPredictions.length === 0 ? <EmptyState message="No predictions yet" /> : (
          <div className="divide-y divide-slate-100">
            {recentPredictions.map((p) => (
              <div key={p.id} className="flex justify-between items-center py-2 text-sm">
                <Link to={`/faculty/students/${p.student}`} className="text-brand-600 hover:underline">{p.predictedScore} points predicted</Link>
                <StatusChip label={p.performanceCategory} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
