import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import api from "../../services/api";
import useLookups from "../../hooks/useLookups";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";
import { useSnackbar } from "../../context/SnackbarContext";

const EMPTY_FORM = {
  name: "", email: "", password: "", phone: "", gender: "", department: "", course: "",
  academicYear: 1, semester: 1, section: "A", admissionYear: new Date().getFullYear(), assignedFaculty: "",
};

export default function AdminStudents() {
  const { departments, courses, faculty } = useLookups({ faculty: true });
  const { show } = useSnackbar();
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 10;
  const [filters, setFilters] = useState({ department: "", academicYear: "", semester: "", search: "" });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  function load() {
    api.get("/students", { params: { ...filters, page, limit } }).then((res) => {
      setStudents(res.data.students);
      setTotal(res.data.total);
    }).catch(() => {});
  }

  useEffect(load, [page, filters.department, filters.academicYear, filters.semester]);

  function handleSearch(e) {
    e.preventDefault();
    setPage(1);
    load();
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/students", form);
      show("Student created");
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch {
      // interceptor surfaces the error
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(id) {
    await api.patch(`/students/${id}/deactivate`);
    load();
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Students</h2>
        <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Student</button>
      </div>

      <div className="card p-4 flex flex-wrap gap-3 items-end">
        <form onSubmit={handleSearch} className="flex-1 min-w-[200px] flex gap-2">
          <input className="input" placeholder="Search name or student ID..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <button className="btn-secondary"><Search size={16} /></button>
        </form>
        <select className="input w-auto" value={filters.department} onChange={(e) => { setPage(1); setFilters({ ...filters, department: e.target.value }); }}>
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input w-auto" value={filters.academicYear} onChange={(e) => { setPage(1); setFilters({ ...filters, academicYear: e.target.value }); }}>
          <option value="">All Academic Years</option>
          {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
        </select>
        <select className="input w-auto" value={filters.semester} onChange={(e) => { setPage(1); setFilters({ ...filters, semester: e.target.value }); }}>
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
        </select>
      </div>

      <div className="card overflow-x-auto">
        {students.length === 0 ? <EmptyState message="No students found" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Student ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Department</th>
                <th className="px-4 py-3 text-left">Year</th>
                <th className="px-4 py-3 text-left">Sem</th>
                <th className="px-4 py-3 text-left">Faculty</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-700">{s.studentId}</td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/students/${s.id}`} className="text-brand-600 font-medium hover:underline">{s.user?.name}</Link>
                  </td>
                  <td className="px-4 py-3">{s.department?.name}</td>
                  <td className="px-4 py-3">{s.academicYear}</td>
                  <td className="px-4 py-3">{s.semester}</td>
                  <td className="px-4 py-3">{s.assignedFaculty?.facultyId || "—"}</td>
                  <td className="px-4 py-3"><StatusChip label={s.isActive ? "Active" : "Inactive"} /></td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-xs text-slate-500 hover:text-red-600" onClick={() => toggleActive(s.id)}>
                      {s.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {total > limit && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>Page {page} of {totalPages} ({total} students)</span>
          <div className="flex gap-2">
            <button className="btn-secondary px-2" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /></button>
            <button className="btn-secondary px-2" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Add Student" onClose={() => setModalOpen(false)} width="max-w-2xl">
        <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
          <div><label className="label">Full Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email</label><input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Password</label><input type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div>
            <label className="label">Gender (optional)</label>
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="">—</option><option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
          <div><label className="label">Date of Birth (optional)</label><input type="date" className="input" value={form.dateOfBirth || ""} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
          <div>
            <label className="label">Department</label>
            <select required className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Select...</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Course</label>
            <select required className="input" value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}>
              <option value="">Select...</option>
              {courses.filter((c) => !form.department || c.department?.id === form.department).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><label className="label">Academic Year</label><input type="number" min="1" required className="input" value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: Number(e.target.value) })} /></div>
          <div><label className="label">Semester</label><input type="number" min="1" max="8" required className="input" value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} /></div>
          <div><label className="label">Section</label><input className="input" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} /></div>
          <div><label className="label">Admission Year</label><input type="number" required className="input" value={form.admissionYear} onChange={(e) => setForm({ ...form, admissionYear: Number(e.target.value) })} /></div>
          <div className="col-span-2">
            <label className="label">Assigned Faculty (optional)</label>
            <select className="input" value={form.assignedFaculty} onChange={(e) => setForm({ ...form, assignedFaculty: e.target.value })}>
              <option value="">None</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.user?.name} ({f.facultyId})</option>)}
            </select>
          </div>
          <div className="col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Create Student"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
