import { useEffect, useState } from "react";
import api from "../services/api";

// Debounced searchable student dropdown shared by Academic Records and
// Predict Performance — both need "pick one of my students" with the same
// server-side scoping (faculty only sees their own) already enforced by
// GET /students.
export default function StudentPicker({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const handle = setTimeout(() => {
      api.get("/students", { params: { search: query, limit: 20 } })
        .then((res) => setOptions(res.data.students))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <div className="space-y-2">
      <input className="input" placeholder="Search student by name or ID..." value={query} onChange={(e) => setQuery(e.target.value)} />
      <select className="input" value={value || ""} onChange={(e) => onChange(options.find((o) => o.id === e.target.value) || null)}>
        <option value="">{loading ? "Loading..." : "Select a student..."}</option>
        {options.map((s) => (
          <option key={s.id} value={s.id}>{s.user?.name} ({s.studentId}) — Year {s.academicYear}, Sem {s.semester}</option>
        ))}
      </select>
    </div>
  );
}
