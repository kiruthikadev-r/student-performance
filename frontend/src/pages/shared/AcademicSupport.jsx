import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import StatusChip from "../../components/StatusChip";
import EmptyState from "../../components/EmptyState";

function sourceLabel(row) {
  if (row.source === "prediction") return `From a prediction run ${dayjs(row.asOf).format("DD MMM, h:mm A")}`;
  if (row.source === "record") return `From Semester ${row.latestRecord?.semester} academic record`;
  return "No academic record or prediction yet";
}

export default function AcademicSupport() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api.get("/academic-support").then((res) => {
      setRows(res.data.rows);
      setSummary(res.data.summary);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Early Academic Support</h2>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">{summary["Good Progress"]}</p>
            <p className="text-xs text-slate-500">Good Progress</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{summary["Moderate Progress"]}</p>
            <p className="text-xs text-slate-500">Moderate Progress</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{summary["Needs Academic Support"]}</p>
            <p className="text-xs text-slate-500">Needs Academic Support</p>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        {rows.length === 0 ? <EmptyState message="No students found" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Student</th><th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-left">Indicators</th><th className="px-4 py-3 text-left">Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.student.id} className="hover:bg-slate-50 align-top">
                  <td className="px-4 py-3">
                    <Link to={`/${user.role}/students/${r.student.id}`} className="text-brand-600 font-medium hover:underline">{r.student.user?.name}</Link>
                    <p className="text-xs text-slate-400">{r.student.studentId}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusChip label={r.category} />
                    <p className="text-[11px] text-slate-400 mt-1">{sourceLabel(r)}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{r.indicators.join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{r.recommendations[0] || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
