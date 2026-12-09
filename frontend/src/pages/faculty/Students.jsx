import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";

export default function FacultyStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");

  function load() {
    api.get("/students", { params: { search, limit: 100 } }).then((res) => setStudents(res.data.students)).catch(() => {});
  }
  useEffect(load, []);

  function handleSearch(e) {
    e.preventDefault();
    load();
  }

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">My Students</h2>
      <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
        <input className="input" placeholder="Search name or student ID..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn-secondary"><Search size={16} /></button>
      </form>
      <div className="card overflow-x-auto">
        {students.length === 0 ? <EmptyState message="No students assigned to you yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Student ID</th><th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Course</th><th className="px-4 py-3 text-left">Year</th>
                <th className="px-4 py-3 text-left">Sem</th>
                <th className="px-4 py-3 text-left">Section</th><th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{s.studentId}</td>
                  <td className="px-4 py-3"><Link to={`/faculty/students/${s.id}`} className="text-brand-600 font-medium hover:underline">{s.user?.name}</Link></td>
                  <td className="px-4 py-3">{s.course?.name}</td>
                  <td className="px-4 py-3">{s.academicYear}</td>
                  <td className="px-4 py-3">{s.semester}</td>
                  <td className="px-4 py-3">{s.section}</td>
                  <td className="px-4 py-3"><StatusChip label={s.isActive ? "Active" : "Inactive"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
