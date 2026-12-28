import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Download, FileText } from "lucide-react";
import dayjs from "dayjs";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import StatusChip from "../../components/StatusChip";
import EmptyState from "../../components/EmptyState";
import { downloadStudentReportPdf } from "../../utils/studentReportPdf";
import { useSnackbar } from "../../context/SnackbarContext";

export default function StudentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { show } = useSnackbar();
  const photoRef = useRef(null);
  const [student, setStudent] = useState(null);
  const [records, setRecords] = useState([]);
  const [support, setSupport] = useState(null);
  const [predictions, setPredictions] = useState([]);

  function load() {
    api.get(`/students/${id}`).then((res) => setStudent(res.data.student)).catch(() => {});
    api.get(`/academic-records/student/${id}`).then((res) => {
      setRecords(res.data.records);
      setSupport(res.data.support);
    }).catch(() => {});
    api.get(`/predictions/student/${id}`).then((res) => setPredictions(res.data.predictions)).catch(() => {});
  }
  useEffect(load, [id]);

  async function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("photo", file);
    await api.post(`/students/${id}/photo`, formData, { headers: { "Content-Type": "multipart/form-data" } }).then(() => {
      show("Photo updated");
      load();
    }).catch(() => {});
    e.target.value = "";
  }

  async function handleDownloadReport() {
    const { data } = await api.get(`/reports/student/${id}/data`);
    downloadStudentReportPdf(data);
  }

  if (!student) return null;
  const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api$/, "");

  return (
    <div className="space-y-5">
      <button className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> Back
      </button>

      <div className="card p-5 flex flex-wrap items-center gap-5">
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-brand-100 overflow-hidden flex items-center justify-center text-2xl font-bold text-brand-600">
            {student.profilePhoto ? <img src={`${apiBase}${student.profilePhoto}`} alt="" className="w-full h-full object-cover" /> : student.user?.name?.[0]}
          </div>
          {(user.role === "admin" || user.role === "faculty") && (
            <button className="absolute bottom-0 right-0 bg-white rounded-full p-1.5 shadow border border-slate-200" onClick={() => photoRef.current.click()}>
              <Camera size={14} />
            </button>
          )}
          <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        </div>
        <div className="flex-1 min-w-[200px]">
          <h2 className="text-xl font-bold text-slate-800">{student.user?.name}</h2>
          <p className="text-sm text-slate-500">{student.studentId} · {student.user?.email}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <StatusChip label={student.isActive ? "Active" : "Inactive"} />
            {support && <StatusChip label={support.category} />}
          </div>
        </div>
        <button className="btn-secondary" onClick={handleDownloadReport}><Download size={16} /> Download Report</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <InfoItem label="Department" value={student.department?.name} />
        <InfoItem label="Course" value={student.course?.name} />
        <InfoItem label="Semester" value={student.semester} />
        <InfoItem label="Section" value={student.section} />
        <InfoItem label="Academic Year" value={student.academicYear} />
        <InfoItem label="Join Date" value={student.joinDate ? dayjs(student.joinDate).format("DD MMM YYYY") : "—"} />
        <InfoItem label="Phone" value={student.phone || "—"} />
        <InfoItem label="Assigned Faculty" value={student.assignedFaculty?.facultyId || "—"} />
      </div>

      {support && support.indicators.length > 0 && (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-2">
            <FileText size={16} className="text-amber-600" />
            <h3 className="font-semibold text-slate-800">Academic Support Indicators</h3>
          </div>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1 mb-3">
            {support.indicators.map((i) => <li key={i}>{i}</li>)}
          </ul>
          <p className="text-xs font-semibold text-slate-500 mb-1">Recommendations</p>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
            {support.recommendations.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Academic Record History</h3>
        {records.length === 0 ? <EmptyState message="No academic records yet" /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="px-3 py-2 text-left">Sem</th><th className="px-3 py-2 text-left">Attendance</th>
                  <th className="px-3 py-2 text-left">Internal</th><th className="px-3 py-2 text-left">Assignments</th>
                  <th className="px-3 py-2 text-left">Study Hrs</th><th className="px-3 py-2 text-left">Final Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">{r.semester}</td>
                    <td className="px-3 py-2">{r.attendancePercentage}%</td>
                    <td className="px-3 py-2">{r.internalMarks}</td>
                    <td className="px-3 py-2">{r.assignmentCompletion}%</td>
                    <td className="px-3 py-2">{r.studyHours}</td>
                    <td className="px-3 py-2">{r.finalExamMarks ?? <span className="text-slate-400">Pending</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Prediction History</h3>
        {predictions.length === 0 ? <EmptyState message="No predictions generated yet" /> : (
          <div className="divide-y divide-slate-100">
            {predictions.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 text-sm">
                <div>
                  <p className="font-semibold">{p.predictedScore} — {p.predictedGrade}</p>
                  <p className="text-xs text-slate-400">{dayjs(p.createdAt).format("DD MMM YYYY, HH:mm")}</p>
                </div>
                <StatusChip label={p.performanceCategory} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="font-medium text-slate-800">{value}</p>
    </div>
  );
}
