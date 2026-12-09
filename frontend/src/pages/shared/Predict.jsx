import { useState } from "react";
import { Sparkles } from "lucide-react";
import api from "../../services/api";
import StudentPicker from "../../components/StudentPicker";
import StatusChip from "../../components/StatusChip";
import { useSnackbar } from "../../context/SnackbarContext";

const FIELDS = [
  ["attendancePercentage", "Attendance Percentage", 0, 100],
  ["previousSemesterMarks", "Previous Semester Marks", 0, 100],
  ["internalMarks", "Internal Marks", 0, 100],
  ["assignmentCompletion", "Assignment Completion %", 0, 100],
  ["assignmentMarks", "Assignment Marks", 0, 100],
  ["studyHours", "Study Hours", 0, 24],
  ["classParticipation", "Class Participation", 0, 10],
  ["previousExamScore", "Previous Examination Marks", 0, 100],
  ["practicalMarks", "Practical Marks", 0, 100],
];
const EMPTY_FORM = Object.fromEntries(FIELDS.map(([key]) => [key, ""]));

export default function Predict() {
  const { show } = useSnackbar();
  const [student, setStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!student) return show("Select a student first", "error");
    setLoading(true);
    setResult(null);
    try {
      const { data } = await api.post("/predictions", {
        studentId: student.id,
        ...Object.fromEntries(FIELDS.map(([key]) => [key, Number(form[key])])),
      });
      setResult(data);
    } catch {
      // interceptor surfaces the error
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Predict Student Performance</h2>

      <form onSubmit={handleSubmit} className="card p-5 space-y-4">
        <div>
          <label className="label">Select Student</label>
          <StudentPicker value={student?.id} onChange={setStudent} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FIELDS.map(([key, label, min, max]) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input type="number" min={min} max={max} step="0.1" required className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
        </div>
        <button type="submit" className="btn-primary" disabled={loading}>
          <Sparkles size={16} /> {loading ? "Predicting..." : "Predict Performance"}
        </button>
      </form>

      {result && (
        <div className="card p-5 space-y-3">
          <h3 className="font-semibold text-slate-800">Prediction Result — {student.user?.name} ({student.studentId})</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <ResultItem label="Predicted Score" value={result.prediction.predictedScore} />
            <ResultItem label="Expected Grade" value={result.prediction.predictedGrade} />
            <ResultItem label="Category" value={<StatusChip label={result.prediction.performanceCategory} />} />
            <ResultItem label="Model Used" value={`${result.prediction.regressionModel} / ${result.prediction.classificationModel}`} small />
          </div>
          {result.academicIndicators.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Academic Indicators</p>
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-0.5">
                {result.academicIndicators.map((i) => <li key={i}>{i}</li>)}
              </ul>
            </div>
          )}
          {result.recommendations.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 mb-1">Improvement Suggestions</p>
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-0.5">
                {result.recommendations.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          )}
          <p className="text-xs text-slate-400 italic">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
}

function ResultItem({ label, value, small }) {
  return (
    <div className="bg-slate-50 rounded-lg p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <div className={small ? "text-xs font-medium mt-0.5" : "text-lg font-bold text-slate-800 mt-0.5"}>{value}</div>
    </div>
  );
}
