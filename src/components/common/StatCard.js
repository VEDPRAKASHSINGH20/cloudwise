const TONE_CLASSES = {
  neutral: "text-slate-900",
  good: "text-emerald-700",
  bad: "text-red-700",
  warning: "text-amber-700",
};

export default function StatCard({ label, value, hint, tone = "neutral" }) {
  return (
    <div className="panel">
      <p className="text-sm text-slate-600">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${TONE_CLASSES[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
