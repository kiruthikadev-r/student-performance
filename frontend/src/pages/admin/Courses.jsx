import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../../services/api";
import useLookups from "../../hooks/useLookups";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import { useSnackbar } from "../../context/SnackbarContext";

export default function AdminCourses() {
  const { departments } = useLookups({ courses: false });
  const { show } = useSnackbar();
  const [courses, setCourses] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", department: "", durationYears: 4 });
  const [toDelete, setToDelete] = useState(null);

  function load() {
    api.get("/courses").then((res) => setCourses(res.data.courses)).catch(() => {});
  }
  useEffect(load, []);

  async function handleCreate(e) {
    e.preventDefault();
    await api.post("/courses", form).then(() => {
      show("Course created");
      setModalOpen(false);
      setForm({ name: "", code: "", department: "", durationYears: 4 });
      load();
    }).catch(() => {});
  }

  async function handleDelete() {
    await api.delete(`/courses/${toDelete.id}`).then(() => {
      show("Course deleted");
      setToDelete(null);
      load();
    }).catch(() => setToDelete(null));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Courses</h2>
        <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Course</button>
      </div>

      <div className="card overflow-x-auto">
        {courses.length === 0 ? <EmptyState message="No courses yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Code</th>
                <th className="px-4 py-3 text-left">Department</th><th className="px-4 py-3 text-left">Duration</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.code}</td>
                  <td className="px-4 py-3">{c.department?.name}</td>
                  <td className="px-4 py-3">{c.durationYears} yrs</td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-slate-400 hover:text-red-600" onClick={() => setToDelete(c)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} title="Add Course" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label className="label">Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Code</label><input required className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          <div>
            <label className="label">Department</label>
            <select required className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Select...</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div><label className="label">Duration (years)</label><input type="number" min="1" max="6" className="input" value={form.durationYears} onChange={(e) => setForm({ ...form, durationYears: Number(e.target.value) })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete} title="Delete Course"
        message={`Delete "${toDelete?.name}"? This cannot be undone.`}
        onConfirm={handleDelete} onCancel={() => setToDelete(null)} confirmLabel="Delete" danger
      />
    </div>
  );
}
