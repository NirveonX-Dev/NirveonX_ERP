// A small coloured dot and a word. The dot carries the state, the text stays calm.
const DOTS = {
  pending: "bg-amber-500", open: "bg-amber-500", requested: "bg-amber-500", unread: "bg-amber-500", expiring: "bg-amber-500", medium: "bg-amber-500",
  approved: "bg-emerald-500", resolved: "bg-emerald-500", done: "bg-emerald-500", valid: "bg-emerald-500", assigned: "bg-emerald-500",
  rejected: "bg-red-500", expired: "bg-red-500", high: "bg-red-500", critical: "bg-red-600",
  inprogress: "bg-sky-500", investigating: "bg-sky-500",
};
const LABELS = { inprogress: "In progress", todo: "To do" };

export default function StatusBadge({ status }) {
  if (!status) return null;
  const label = LABELS[status] || status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 whitespace-nowrap">
      <span className={`w-1.5 h-1.5 rounded-full ${DOTS[status] || "bg-slate-300"}`} />
      {label}
    </span>
  );
}
