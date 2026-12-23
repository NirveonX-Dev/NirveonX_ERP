// One quiet line of ticket details: "High · Master App · M · frontend, urgent".
// Only high priority gets a colour, so it's the thing that stands out.
const PRIORITY = { high: "High", medium: "Medium", low: "Low" };

export default function TaskMeta({ task, status, maxTags = 2 }) {
  const tags = (task.tags || []).slice(0, maxTags).join(", ");
  const rest = [status, task.project, task.size, tags].filter(Boolean).join(" · ");
  return (
    <div className="text-xs text-slate-500 leading-relaxed">
      {PRIORITY[task.priority] && (
        <span className={task.priority === "high" ? "text-red-600 font-medium" : ""}>{PRIORITY[task.priority]}</span>
      )}
      {rest && ` · ${rest}`}
    </div>
  );
}
