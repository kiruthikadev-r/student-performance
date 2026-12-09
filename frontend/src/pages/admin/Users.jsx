import { useEffect, useState } from "react";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";
import StatusChip from "../../components/StatusChip";
import { useSnackbar } from "../../context/SnackbarContext";

export default function AdminUsers() {
  const { show } = useSnackbar();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState("");

  function load() {
    api.get("/users", { params: roleFilter ? { role: roleFilter } : {} }).then((res) => setUsers(res.data.users)).catch(() => {});
  }
  useEffect(load, [roleFilter]);

  async function toggleActive(u) {
    await api.patch(`/users/${u.id}/toggle-active`).then(load).catch(() => {});
  }

  async function resetPassword(u) {
    const newPassword = window.prompt(`New password for ${u.name} (min 6 characters):`);
    if (!newPassword) return;
    await api.post(`/users/${u.id}/reset-password`, { newPassword }).then(() => show("Password reset")).catch(() => {});
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-800">User Accounts</h2>
        <select className="input w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option><option value="admin">Admin</option><option value="faculty">Faculty</option><option value="student">Student</option>
        </select>
      </div>
      <div className="card overflow-x-auto">
        {users.length === 0 ? <EmptyState message="No users found" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Role</th><th className="px-4 py-3 text-left">Status</th><th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 capitalize">{u.role}</td>
                  <td className="px-4 py-3"><StatusChip label={u.isActive ? "Active" : "Inactive"} /></td>
                  <td className="px-4 py-3 text-right space-x-3">
                    <button className="text-xs text-brand-600 font-semibold" onClick={() => resetPassword(u)}>Reset Password</button>
                    {u.role !== "admin" && (
                      <button className="text-xs text-slate-500 hover:text-red-600" onClick={() => toggleActive(u)}>
                        {u.isActive ? "Deactivate" : "Reactivate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
