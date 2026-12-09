const COLOR_MAP = {
  primary: "bg-brand-50 text-brand-600",
  secondary: "bg-accent-50 text-brand-700",
  success: "bg-emerald-50 text-emerald-600",
  warning: "bg-amber-50 text-amber-600",
  error: "bg-red-50 text-red-600",
};

export default function StatCard({ icon: Icon, label, value, suffix = "", color = "primary" }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${COLOR_MAP[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-xl font-bold text-slate-800">{value}{suffix}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}
