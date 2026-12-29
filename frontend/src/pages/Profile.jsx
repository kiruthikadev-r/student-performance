import { useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSnackbar } from "../context/SnackbarContext";

export default function Profile() {
  const { user } = useAuth();
  const { show } = useSnackbar();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      show("New password and confirmation do not match", "error");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/change-password", { currentPassword: form.currentPassword, newPassword: form.newPassword });
      show("Password updated successfully");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch {
      // interceptor already surfaced the error
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl space-y-5">
      <h2 className="text-xl font-bold text-slate-800">My Profile</h2>

      <div className="card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><p className="text-xs text-slate-500">Name</p><p className="font-medium">{user?.name}</p></div>
        <div><p className="text-xs text-slate-500">Email</p><p className="font-medium">{user?.email}</p></div>
        <div><p className="text-xs text-slate-500">Role</p><p className="font-medium capitalize">{user?.role}</p></div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Change Password</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input type="password" required className="input" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" required className="input" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input type="password" required className="input" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>Update Password</button>
        </form>
      </div>
    </div>
  );
}
