import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import api from "../../services/api";
import StudentPicker from "../../components/StudentPicker";
import EmptyState from "../../components/EmptyState";
import { useSnackbar } from "../../context/SnackbarContext";

const FIELDS = [
  ["attendancePercentage", "Attendance Percentage", 0, 100],
  ["previousSemesterMarks", "Previous Semester Marks", 0, 100],
  ["internalMarks", "Internal Assessment Marks", 0, 100],
  ["assignmentCompletion", "Assignment Completion %", 0, 100],
  ["assignmentMarks", "Assignment Marks", 0, 100],
  ["studyHours", "Study Hours Per Day", 0, 24],
  ["classParticipation", "Class Participation Score", 0, 10],
  ["previousExamScore", "Previous Examination Marks", 0, 100],
  ["practicalMarks", "Practical Examination Marks", 0, 100],
];

const EMPTY_FORM = Object.fromEntries(FIELDS.map(([key]) => [key, ""]));

export default function AcademicRecords() {
  const { show } = useSnackbar();
  const [student, setStudent] = useState(null);
  const [semester, setSemester] = useState(1);
  const [academicYear, setAcademicYear] = useState(1);
  const [finalExamMarks, setFinalExamMarks] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [history, setHistory] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!student) return;
    setSemester(student.semester);
    setAcademicYear(student.academicYear);
    loadHistory(student.id);
  }, [student?.id]);

  function loadHistory(studentId) {
    api.get(`/academic-records/student/${studentId}`).then((res) => setHistory(res.data.records)).catch(() => {});
  }

  useEffect(() => {
    if (!student) return;
    const existing = history.find((r) => r.semester === Number(semester));
    if (existing) {
      setForm(Object.fromEntries(FIELDS.map(([key]) => [key, existing[key]])));
      setFinalExamMarks(existing.finalExamMarks ?? "");
    } else {
      setForm(EMPTY_FORM);
      setFinalExamMarks("");
    }
  }, [semester, history]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!student) return show("Select a student first", "error");
    setSaving(true);
    try {
      const payload = {
        student: student.id, semester: Number(semester), academicYear: Number(academicYear),
        ...Object.fromEntries(FIELDS.map(([key]) => [key, Number(form[key])])),
      };
      if (finalExamMarks !== "") payload.finalExamMarks = Number(finalExamMarks);
      await api.post("/academic-records", payload);
      show("Academic record saved");
      loadHistory(student.id);
    } catch {
      // interceptor surfaces the error
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Academic Records</h2>

      <div className="card p-5">
        <label className="label">Select Student</label>
        <StudentPicker value={student?.id} onChange={setStudent} />
      </div>

      {student && (
        <>
          <form onSubmit={handleSubmit} className="card p-5 space-y-4">
            <div className="flex flex-wrap gap-4">
              <div><label className="label">Semester</label><input type="number" min="1" max="8" className="input w-28" value={semester} onChange={(e) => setSemester(e.target.value)} /></div>
              <div><label className="label">Academic Year</label><input type="number" min="1" className="input w-28" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} /></div>
              <div><label className="label">Final Exam Marks (if completed)</label><input type="number" min="0" max="100" className="input w-40" value={finalExamMarks} onChange={(e) => setFinalExamMarks(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FIELDS.map(([key, label, min, max]) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input type="number" min={min} max={max} step="0.1" required className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <button type="submit" className="btn-primary" disabled={saving}><Save size={16} /> {saving ? "Saving..." : "Save Academic Record"}</button>
          </form>

          <div className="card p-5">
            <h3 className="font-semibold text-slate-800 mb-3">History for {student.user?.name}</h3>
            {history.length === 0 ? <EmptyState message="No records yet" /> : (
              <div className="overflow-x-auto"><table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr><th className="px-3 py-2 text-left">Sem</th><th className="px-3 py-2 text-left">Attendance</th><th className="px-3 py-2 text-left">Internal</th><th className="px-3 py-2 text-left">Final Marks</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((r) => (
                    <tr key={r.id}><td className="px-3 py-2">{r.semester}</td><td className="px-3 py-2">{r.attendancePercentage}%</td><td className="px-3 py-2">{r.internalMarks}</td><td className="px-3 py-2">{r.finalExamMarks ?? "Pending"}</td></tr>
                  ))}
                </tbody>
              </table></div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
