
import { useEffect, useState } from "react";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

export default function StudentAcademicRecords() {
  const [records, setRecords] = useState([]);
  const [support, setSupport] = useState(null);

  useEffect(() => {
    api.get("/students/me").then((res) => {
      const studentId = res.data.student.id;
      api.get(`/academic-records/student/${studentId}`).then((r) => {
        setRecords(r.data.records);
        setSupport(r.data.support);
      }).catch(() => {});
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">My Academic Records</h2>

      {support && (
        <div className="card p-5 flex items-center gap-3">
          <StatusChip label={support.category} />
          {support.recommendations?.length > 0 && (
            <p className="text-sm text-slate-600">{support.recommendations[0]}</p>
          )}
        </div>
      )}

      <div className="card overflow-x-auto">
        {records.length === 0 ? <EmptyState message="No academic records yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Sem</th><th className="px-4 py-3 text-left">Attendance</th>
                <th className="px-4 py-3 text-left">Internal Marks</th><th className="px-4 py-3 text-left">Assignment Completion</th>
                <th className="px-4 py-3 text-left">Study Hours</th><th className="px-4 py-3 text-left">Previous Exam</th>
                <th className="px-4 py-3 text-left">Practical</th><th className="px-4 py-3 text-left">Final Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">{r.semester}</td>
                  <td className="px-4 py-3">{r.attendancePercentage}%</td>
                  <td className="px-4 py-3">{r.internalMarks}</td>
                  <td className="px-4 py-3">{r.assignmentCompletion}%</td>
                  <td className="px-4 py-3">{r.studyHours}</td>
                  <td className="px-4 py-3">{r.previousExamScore}</td>
                  <td className="px-4 py-3">{r.practicalMarks}</td>
                  <td className="px-4 py-3 font-semibold">{r.finalExamMarks ?? <span className="text-slate-400 font-normal">Pending</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
