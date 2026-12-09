import { useEffect, useState } from "react";
import dayjs from "dayjs";
import api from "../../services/api";
import EmptyState from "../../components/EmptyState";

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 25;

  useEffect(() => {
    api.get("/audit-logs", { params: { page, limit } }).then((res) => {
      setLogs(res.data.logs);
      setTotal(res.data.total);
    }).catch(() => {});
  }, [page]);

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold text-slate-800">Audit Logs</h2>
      <div className="card overflow-x-auto">
        {logs.length === 0 ? <EmptyState message="No activity recorded yet" /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
              <tr><th className="px-4 py-3 text-left">User</th><th className="px-4 py-3 text-left">Action</th><th className="px-4 py-3 text-left">Details</th><th className="px-4 py-3 text-left">When</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">{l.user?.name || "System"}</td>
                  <td className="px-4 py-3 font-mono text-xs">{l.action}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{JSON.stringify(l.details)}</td>
                  <td className="px-4 py-3 text-slate-500">{dayjs(l.createdAt).format("DD MMM YYYY, HH:mm")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {total > limit && (
        <div className="flex justify-end gap-2 text-sm">
          <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <button className="btn-secondary" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
