import { useEffect, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import api from "../../services/api";
import useLookups from "../../hooks/useLookups";
import Modal from "../../components/Modal";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";
import { useSnackbar } from "../../context/SnackbarContext";

const EMPTY_FORM = { name: "", email: "", password: "", department: "", designation: "Faculty", phone: "" };

export default function AdminFaculty() {
  const { departments } = useLookups({ courses: false });
  const { show } = useSnackbar();
  const [faculty, setFaculty] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [editSaving, setEditSaving] = useState(false);

  function load() {
    api.get("/faculty").then((res) => setFaculty(res.data.faculty)).catch(() => {});
  }
  useEffect(load, []);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/faculty", form);
      show("Faculty member added");
      setModalOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch {
      // handled by interceptor
    } finally {
      setSaving(false);
    }
  }

  function openEdit(f) {
    setEditId(f.id);
    setEditForm({
      name: f.user?.name || "",
      department: f.department?.id || "",
      designation: f.designation || "",
      phone: f.phone || "",
    });
    setEditOpen(true);
  }

  async function handleUpdate(e) {
    e.preventDefault();
    setEditSaving(true);
    try {
      await api.put(`/faculty/${editId}`, editForm);
      show("Faculty updated");
      setEditOpen(false);
      load();
    } catch {
      // handled by interceptor
    } finally {
      setEditSaving(false);
    }
  }

  async function toggleActive(f) {
    await api.put(`/faculty/${f.id}`, { isActive: !f.isActive });
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Faculty</h2>
        <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Faculty</button>
      </div>

      <div className="card overflow-x-auto">
        {faculty.length === 0 ? <EmptyState message="No faculty members yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Faculty ID</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Department</th>
                <th className="px-4 py-3 text-left">Designation</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {faculty.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{f.facultyId}</td>
                  <td className="px-4 py-3">{f.user?.name}</td>
                  <td className="px-4 py-3 text-slate-500">{f.user?.email}</td>
                  <td className="px-4 py-3">{f.department?.name}</td>
                  <td className="px-4 py-3">{f.designation}</td>
                  <td className="px-4 py-3"><StatusChip label={f.isActive ? "Active" : "Inactive"} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button className="text-xs text-slate-500 hover:text-brand-600 mr-3" onClick={() => openEdit(f)}>
                      <Pencil size={14} className="inline -mt-0.5 mr-1" />Edit
                    </button>
                    <button className="text-xs text-slate-500 hover:text-red-600" onClick={() => toggleActive(f)}>
                      {f.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} title="Add Faculty" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label className="label">Full Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email</label><input type="email" required className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Password</label><input type="password" required className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div>
            <label className="label">Department</label>
            <select required className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
              <option value="">Select...</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div><label className="label">Designation</label><input className="input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Create Faculty"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={editOpen} title="Edit Faculty" onClose={() => setEditOpen(false)}>
        {editForm && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div><label className="label">Full Name</label><input required className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
            <div>
              <label className="label">Department</label>
              <select required className="input" value={editForm.department} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}>
                <option value="">Select...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div><label className="label">Designation</label><input className="input" value={editForm.designation} onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })} /></div>
            <div><label className="label">Phone</label><input className="input" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEditOpen(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={editSaving}>{editSaving ? "Saving..." : "Save Changes"}</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
