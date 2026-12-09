import { useEffect, useState } from "react";
import api from "../../services/api";

export default function MyProfile() {
  const [student, setStudent] = useState(null);

  useEffect(() => {
    api.get("/students/me").then((res) => setStudent(res.data.student)).catch(() => {});
  }, []);

  if (!student) return null;
  const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api$/, "");

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">My Profile</h2>
      <div className="card p-5 flex items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-brand-100 overflow-hidden flex items-center justify-center text-2xl font-bold text-brand-600">
          {student.profilePhoto ? <img src={`${apiBase}${student.profilePhoto}`} alt="" className="w-full h-full object-cover" /> : student.user?.name?.[0]}
        </div>
        <div>
          <h3 className="text-lg font-bold">{student.user?.name}</h3>
          <p className="text-sm text-slate-500">{student.studentId} · {student.user?.email}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <InfoItem label="Department" value={student.department?.name} />
        <InfoItem label="Course" value={student.course?.name} />
        <InfoItem label="Semester" value={student.semester} />
        <InfoItem label="Section" value={student.section} />
        <InfoItem label="Academic Year" value={student.academicYear} />
        <InfoItem label="Admission Year" value={student.admissionYear} />
        <InfoItem label="Phone" value={student.phone || "—"} />
        <InfoItem label="Assigned Faculty" value={student.assignedFaculty?.facultyId || "—"} />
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
