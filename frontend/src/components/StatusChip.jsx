const COLOR_MAP = {
  Excellent: "bg-emerald-100 text-emerald-700",
  Good: "bg-brand-100 text-brand-700",
  Average: "bg-amber-100 text-amber-700",
  "Needs Improvement": "bg-red-100 text-red-700",
  "Good Progress": "bg-emerald-100 text-emerald-700",
  "Moderate Progress": "bg-amber-100 text-amber-700",
  "Needs Academic Support": "bg-red-100 text-red-700",
  Active: "bg-emerald-100 text-emerald-700",
  Inactive: "bg-slate-100 text-slate-600",
};

export default function StatusChip({ label }) {
  return <span className={`badge ${COLOR_MAP[label] || "bg-slate-100 text-slate-600"}`}>{label}</span>;
}
