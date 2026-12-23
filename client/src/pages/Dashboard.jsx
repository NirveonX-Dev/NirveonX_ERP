import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import Avatar from "../components/Avatar";
import StatusBadge from "../components/StatusBadge";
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

// One row of the summary: a label and its number, linking to the matching page.
function Stat({ label, value, to }) {
  return (
    <Link to={to} className="flex md:block items-baseline justify-between px-4 py-3 md:py-4 hover:bg-slate-50">
      <span className="text-sm md:text-xs text-slate-500">{label}</span>
      <span className="md:block md:mt-1 text-base md:text-2xl font-semibold text-ink tabular-nums">{value ?? "–"}</span>
    </Link>
  );
}

function shortDate(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString([], { day: "numeric", month: "short" });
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
    <Layout title={`Welcome, ${user?.name?.split(" ")[0]}`}>
      {interns.length > 0 && (
        <p className="mb-4 text-sm text-slate-600">
          <span className="font-medium text-ink">{interns.length} internship{interns.length > 1 ? "s" : ""}</span> ending within 3 days:{" "}
          {interns.map((i) => i.name).join(", ")}
        </p>
      )}

      <div className="card overflow-hidden grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
        <Stat to="/tasks" label="My open tasks" value={summary?.myOpenTasks} />
        <Stat to={canReview ? "/approvals" : "/leaves"} label="Pending approvals" value={summary?.pendingApprovals} />
        <Stat to="/esupport" label="Open tickets" value={summary?.openTickets} />
        <Stat to={["hr", "lead", "superadmin"].includes(user?.role) ? "/users" : "/chat"} label="Total employees" value={summary?.totalEmployees} />
        <Stat to="/roster" label="Active interns" value={summary?.activeInterns} />
      </div>

      {myTickets.length > 0 && (
        <div className="mt-6 card p-4">
          <SectionHeader title={`Your tickets (${myTickets.length})`} linkTo="/tasks" linkLabel="View all" />
          <div className="divide-y divide-slate-100">
            {myTickets.slice(0, 5).map((t) => (
              <Link key={t._id} to="/tasks" className="py-2.5 flex items-center gap-4 text-sm hover:text-brand-600">
                <span className="flex-1 min-w-0">
                  <span className="block truncate">{t.title}</span>
                  <span className="block text-xs text-slate-400 mt-0.5">
                    {[t.ticketKey, t.dueDate && `Due ${shortDate(t.dueDate)}`].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {!canReview && (
        <div className="mt-8 text-sm text-slate-500">
          Use the menu to reach everything else in the ERP.
        </div>
      )}

      {overview && (
        <div className="mt-6 space-y-6">
          {(overview.topLeader || overview.allTimeLeader) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {overview.topLeader && (
                <div className="card p-4">
                  <SectionHeader title="This week's leader" linkTo="/leaderboard" linkLabel="Full leaderboard" />
                  <div className="flex items-center gap-3">
                    <Avatar user={overview.topLeader.user} size={7} />
                    <span className="text-sm font-medium flex-1">{overview.topLeader.user.name}</span>
                    <span className="text-sm font-semibold text-ink tabular-nums">{overview.topLeader.totalPoints} pts</span>
                  </div>
                </div>
              )}

              {overview.allTimeLeader && (
                <div className="card p-4">
                  <SectionHeader title="All-time high score" linkTo="/leaderboard" linkLabel="Full leaderboard" />
                  <div className="flex items-center gap-3">
                    <Avatar user={overview.allTimeLeader.user} size={7} />
                    <span className="text-sm font-medium flex-1">{overview.allTimeLeader.user.name}</span>
                    <span className="text-sm font-semibold text-ink tabular-nums">{overview.allTimeLeader.totalPoints} pts</span>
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
                          <span className="text-slate-400 tabular-nums">{d.done}/{d.total}</span>
                        </div>
                        <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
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
                    <span className="text-xs text-slate-500 capitalize shrink-0">{a.kind}</span>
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