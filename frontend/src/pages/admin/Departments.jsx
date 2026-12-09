import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api from "../../services/api";
import Modal from "../../components/Modal";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import { useSnackbar } from "../../context/SnackbarContext";

export default function AdminDepartments() {
  const { show } = useSnackbar();
  const [departments, setDepartments] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", code: "" });
  const [toDelete, setToDelete] = useState(null);

  function load() {
    api.get("/departments").then((res) => setDepartments(res.data.departments)).catch(() => {});
  }
  useEffect(load, []);

  async function handleCreate(e) {
    e.preventDefault();
    await api.post("/departments", form).then(() => {
      show("Department created");
      setModalOpen(false);
      setForm({ name: "", code: "" });
      load();
    }).catch(() => {});
  }

  async function handleDelete() {
    await api.delete(`/departments/${toDelete.id}`).then(() => {
      show("Department deleted");
      setToDelete(null);
      load();
    }).catch(() => setToDelete(null));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">Departments</h2>
        <button className="btn-primary" onClick={() => setModalOpen(true)}><Plus size={16} /> Add Department</button>
      </div>

      <div className="card overflow-x-auto">
        {departments.length === 0 ? <EmptyState message="No departments yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Code</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{d.name}</td>
                  <td className="px-4 py-3">{d.code}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="text-slate-400 hover:text-red-600" onClick={() => setToDelete(d)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} title="Add Department" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div><label className="label">Name</label><input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Code</label><input required className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete} title="Delete Department"
        message={`Delete "${toDelete?.name}"? This cannot be undone.`}
        onConfirm={handleDelete} onCancel={() => setToDelete(null)} confirmLabel="Delete" danger
      />
    </div>
  );
}
