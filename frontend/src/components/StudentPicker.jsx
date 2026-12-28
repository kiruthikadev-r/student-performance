import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import api from "../services/api";

function labelFor(s) {
  return `${s.user?.name} (${s.studentId}) — Year ${s.academicYear}, Sem ${s.semester}`;
}

// Single searchable combobox shared by Academic Records, Predict Performance
// and Reports — one field you type into, with a live-filtered dropdown of
// matches right underneath, instead of a separate search box stacked above
// an unrelated plain <select> (the two used to search independently of each
// other, which only ever confused which one actually picked the student).
export default function StudentPicker({ value, onChange }) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!value) setSelected(null);
  }, [value]);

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

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSelect(s) {
    setSelected(s);
    setQuery("");
    setOpen(false);
    onChange(s);
  }

  function handleInputChange(e) {
    setQuery(e.target.value);
    setOpen(true);
    if (selected) {
      setSelected(null);
      onChange(null);
    }
  }

  const displayValue = open ? query : selected ? labelFor(selected) : query;

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <input
          className="input pr-8"
          placeholder="Search student by name or ID..."
          value={displayValue}
          onChange={handleInputChange}
          onFocus={() => setOpen(true)}
        />
        <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      </div>
      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <p className="px-3 py-2 text-sm text-slate-400">Loading...</p>
          ) : options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-400">No students found</p>
          ) : (
            options.map((s) => (
              <button
                type="button"
                key={s.id}
                className="block w-full text-left px-3 py-2 text-sm hover:bg-brand-50"
                onClick={() => handleSelect(s)}
              >
                {labelFor(s)}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
