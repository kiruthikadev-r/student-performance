import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { Users, GraduationCap, ClipboardCheck, TrendingUp, AlertTriangle, ThumbsUp } from "lucide-react";
import api from "../../services/api";
import StatCard from "../../components/StatCard";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

const CATEGORY_COLORS = { Excellent: "#1a9c6b", Good: "#1554b3", Average: "#e6a23c", "Needs Improvement": "#d64545" };

export default function AdminDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard/admin").then((res) => setData(res.data)).catch(() => {});
  }, []);

  if (!data) return null;
  const { stats, charts, modelSummary, recentStudents, recentPredictions } = data;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Users} label="Total Students" value={stats.totalStudents} color="primary" />
        <StatCard icon={GraduationCap} label="Total Faculty" value={stats.totalFaculty} color="secondary" />
        <StatCard icon={ClipboardCheck} label="Avg Attendance" value={stats.averageAttendance} suffix="%" color="success" />
        <StatCard icon={TrendingUp} label="Avg Internal Marks" value={stats.averageInternalMarks} color="primary" />
        <StatCard icon={AlertTriangle} label="At Risk (Current Indicators)" value={stats.studentsAtRisk} color="error" />
        <StatCard icon={ThumbsUp} label="On Track (Current Indicators)" value={stats.studentsGoodPerformance} color="success" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="card p-5 h-80">
          <p className="font-semibold text-slate-800 mb-2">Final Exam Result Distribution</p>
          <p className="text-xs text-slate-400 -mt-1 mb-2">Completed results only — a different count than the "Current Indicators" cards above, which look at every active student's latest record regardless of whether a final mark has been entered yet.</p>
          {charts.performanceDistribution.every((d) => d.count === 0) ? <EmptyState message="No finalized results yet" /> : (
            <ResponsiveContainer width="100%" height="88%">
              <PieChart>
                <Pie data={charts.performanceDistribution} dataKey="count" nameKey="category" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {charts.performanceDistribution.map((d, i) => <Cell key={i} fill={CATEGORY_COLORS[d.category]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card p-5 h-80">
          <p className="font-semibold text-slate-800 mb-2">Semester-wise Average Marks</p>
          {charts.semesterTrend.length === 0 ? <EmptyState message="No finalized results yet" /> : (
            <ResponsiveContainer width="100%" height="88%">
              <BarChart data={charts.semesterTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="semester" tickFormatter={(v) => `Sem ${v}`} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="averageMarks" fill="#cd1c18" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card p-5">
          <p className="font-semibold text-slate-800 mb-3">Active ML Model</p>
          {modelSummary ? (
            <div className="space-y-1 text-sm text-slate-600">
              <p>Version: <span className="font-medium text-slate-800">{modelSummary.version}</span></p>
              <p>Regression: <span className="font-medium text-slate-800">{modelSummary.selectedRegressionModel}</span></p>
              <p>Classification: <span className="font-medium text-slate-800">{modelSummary.selectedClassificationModel}</span></p>
            </div>
          ) : <EmptyState message="No model trained yet" />}
        </div>
        <div className="card p-5">
          <p className="font-semibold text-slate-800 mb-3">Recent Students</p>
          {recentStudents.length === 0 ? <EmptyState message="No students yet" /> : (
            <div className="divide-y divide-slate-100">
              {recentStudents.map((s) => (
                <Link key={s.id} to={`/admin/students/${s.id}`} className="flex justify-between py-2 text-sm hover:text-brand-600">
                  <span>{s.user?.name}</span>
                  <span className="text-slate-400">{s.studentId}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="card p-5">
          <p className="font-semibold text-slate-800 mb-3">Recent Predictions</p>
          {recentPredictions.length === 0 ? <EmptyState message="No predictions yet" /> : (
            <div className="divide-y divide-slate-100">
              {recentPredictions.map((p) => (
                <div key={p.id} className="flex justify-between items-center py-2 text-sm">
                  <div>
                    <p>{p.student?.user?.name}</p>
                    <p className="text-xs text-slate-400">{p.predictedScore} — {p.performanceCategory}</p>
                  </div>
                  <StatusChip label={p.performanceCategory} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
