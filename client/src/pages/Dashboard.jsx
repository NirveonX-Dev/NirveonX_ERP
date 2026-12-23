import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import Avatar from "../components/Avatar";
import Icon from "../components/Icon";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const DEPT_LABELS = {
  appdev: "App Development",
  webdev: "Web Development",
  devops: "DevOps",
  growth: "Growth",
  research: "Research",
  hr: "HR",
  leadership: "Leadership",
};

function KpiCard({ label, value, to, icon }) {
  return (
    <Link to={to} className="card p-4 flex items-start justify-between gap-2 active:scale-[0.98] transition">
      <span className="min-w-0">
        <span className="block text-xs text-slate-500">{label}</span>
        <span className="block text-2xl font-bold text-ink mt-1">{value}</span>
      </span>
      <span className="shrink-0 rounded-xl bg-brand-50 text-brand-600 p-2"><Icon name={icon} className="w-4 h-4" /></span>
    </Link>
  );
}

const SHORTCUTS = [
  { to: "/reports", label: "Daily report", icon: "report" },
  { to: "/leaves", label: "Apply leave", icon: "leave" },
  { to: "/chat", label: "Team chat", icon: "chat" },
  { to: "/esupport", label: "Get help", icon: "help" },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function SectionHeader({ title, linkTo, linkLabel }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-semibold text-sm text-ink">{title}</h2>
      {linkTo && <Link to={linkTo} className="text-xs text-brand-600 hover:underline">{linkLabel}</Link>}
    </div>
  );
}

export default function Dashboard() {
  const { user, canReview } = useAuth();
  const [summary, setSummary] = useState(null);
  const [interns, setInterns] = useState([]);
  const [overview, setOverview] = useState(null);
  const [myTickets, setMyTickets] = useState([]);

  useEffect(() => {
    api.get("/dashboard/summary").then((res) => setSummary(res.data));
    if (["hr", "lead", "superadmin"].includes(user?.role)) {
      api.get("/notifications/internships-ending").then((res) => setInterns(res.data));
    }
    api.get("/dashboard/overview").then((res) => setOverview(res.data));
    api.get("/tasks/mine").then((res) => setMyTickets(res.data)).catch(() => {});
  }, [user, canReview]);

  return (
    <Layout title="Home">
      <div className="mb-4 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-500 text-white p-5 shadow-sm">
        <div className="text-sm text-white/80">
          {new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}
        </div>
        <div className="text-xl font-bold mt-0.5">{greeting()}, {user?.name?.split(" ")[0]}</div>
        <div className="grid grid-cols-4 gap-2 mt-4">
          {SHORTCUTS.map((s) => (
            <Link key={s.to} to={s.to} className="flex flex-col items-center gap-1.5 rounded-xl bg-white/15 py-3 px-1 text-center text-[11px] leading-tight font-medium active:bg-white/30">
              <Icon name={s.icon} />
              {s.label}
            </Link>
          ))}
        </div>
      </div>
      {interns.length > 0 && (
        <div className="mb-4 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3">
          <strong>{interns.length}</strong> internship{interns.length > 1 ? "s" : ""} ending within 3 days:{" "}
          {interns.map((i) => i.name).join(", ")}
        </div>
      )}

      {myTickets.length > 0 && (
        <div className="mb-4 card p-4 border-l-4 border-l-brand-500">
          <SectionHeader title={`🎯 Your tickets (${myTickets.length})`} linkTo="/tasks" linkLabel="Open tasks" />
          <div className="divide-y divide-slate-100">
            {myTickets.slice(0, 5).map((t) => (
              <Link key={t._id} to="/tasks" className="py-2.5 flex items-center gap-3 text-sm hover:bg-slate-50 -mx-1 px-1 rounded">
                <span className="flex-1 min-w-0">
                  <span className="block truncate">{t.title}</span>
                  <span className="block text-[11px] font-mono text-slate-400">
                    {t.ticketKey}{t.dueDate && ` · due ${t.dueDate}`}
                  </span>
                </span>
                <span className={`badge shrink-0 ${t.priority === "high" ? "bg-red-50 text-red-700" : t.priority === "medium" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                  {t.status}
                </span>
              </Link>
            ))}
          </div>
          {myTickets.length > 5 && (
            <div className="text-xs text-slate-400 mt-2">+{myTickets.length - 5} more</div>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1">
        <KpiCard icon="users" to={["hr", "lead", "superadmin"].includes(user?.role) ? "/users" : "/chat"} label="Total employees" value={summary?.totalEmployees ?? "..."} />
        <KpiCard icon="star" to="/leaderboard" label="Active interns" value={summary?.activeInterns ?? "..."} />
        <KpiCard icon="check" to={canReview ? "/approvals" : "/leaves"} label="Pending approvals" value={summary?.pendingApprovals ?? "..."} />
        <KpiCard icon="help" to="/esupport" label="Open tickets" value={summary?.openTickets ?? "..."} />
        <KpiCard icon="tasks" to="/tasks" label="My open tasks" value={summary?.myOpenTasks ?? "..."} />
      </div>

      {!canReview && (
        <div className="mt-8 text-sm text-slate-500">
          Use the menu to reach everything else in the ERP.
        </div>
      )}

      {overview && (
        <div className="mt-8 space-y-6">
          {(overview.topLeader || overview.allTimeLeader) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {overview.topLeader && (
                <div className="card p-4">
                  <SectionHeader title="This week's leader" linkTo="/leaderboard" linkLabel="Full leaderboard" />
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🏆</span>
                    <Avatar user={overview.topLeader.user} size={7} />
                    <span className="text-sm font-medium flex-1">{overview.topLeader.user.name}</span>
                    <span className="font-mono font-bold text-brand-600">{overview.topLeader.totalPoints} pts</span>
                  </div>
                </div>
              )}

              {overview.allTimeLeader && (
                <div className="card p-4">
                  <SectionHeader title="All-time high score" linkTo="/leaderboard" linkLabel="Full leaderboard" />
                  <div className="flex items-center gap-3">
                    <span className="text-xl">🌟</span>
                    <Avatar user={overview.allTimeLeader.user} size={7} />
                    <span className="text-sm font-medium flex-1">{overview.allTimeLeader.user.name}</span>
                    <span className="font-mono font-bold text-brand-600">{overview.allTimeLeader.totalPoints} pts</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className={canReview ? "grid grid-cols-1 lg:grid-cols-2 gap-6" : ""}>
            {canReview && (
              <div className="card p-4">
                <SectionHeader title="Department load" />
                <div className="space-y-3">
                  {overview.departmentLoad.map((d) => {
                    const pct = d.total ? Math.round((d.done / d.total) * 100) : 0;
                    return (
                      <div key={d.deptKey}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-600">{DEPT_LABELS[d.deptKey] || d.deptKey}</span>
                          <span className="text-slate-400 font-mono">{d.done}/{d.total}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="card p-4">
              <SectionHeader title="Latest on Leadership Line" linkTo="/leadershipline" linkLabel="Open inbox" />
              <div className="space-y-3">
                {overview.latestLeadershipLine.map((m) => (
                  <div key={m._id} className="flex items-start gap-2">
                    <Avatar user={m.userId} size={6} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{m.subject}</div>
                      <div className="text-xs text-slate-500 truncate">{m.text}</div>
                    </div>
                  </div>
                ))}
                {overview.latestLeadershipLine.length === 0 && (
                  <div className="text-sm text-slate-400">No messages yet</div>
                )}
              </div>
            </div>
          </div>

          {canReview && (
            <div className="card p-4">
              <SectionHeader title="Pending approvals" linkTo="/approvals" linkLabel="View all" />
              <div className="divide-y divide-slate-100">
                {overview.pendingApprovalsPreview.map((a) => (
                  <div key={`${a.kind}-${a.id}`} className="py-2.5 flex items-center gap-3 text-sm">
                    <Avatar user={a.requestedBy} size={6} />
                    <span className="flex-1 min-w-0 truncate">{a.requestedBy?.name} - <span className="text-slate-500">{a.summary}</span></span>
                    <span className="badge bg-slate-100 text-slate-600 capitalize shrink-0">{a.kind}</span>
                  </div>
                ))}
                {overview.pendingApprovalsPreview.length === 0 && (
                  <div className="py-6 text-center text-sm text-slate-400">Nothing pending</div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  );
}