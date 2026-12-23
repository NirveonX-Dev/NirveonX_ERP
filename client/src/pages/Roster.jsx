import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Avatar from "../components/Avatar";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const DAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];
const OPTIONS = [ "wfh",  "leave", "off"]; //may add "oncall", "office".
const COLORS = { office: "text-emerald-700", wfh: "text-ink", oncall: "text-purple-700", leave: "text-amber-700 font-medium", off: "text-slate-400" };
const DAY_LABELS = { office: "Office", wfh: "WFH", oncall: "On call", leave: "Leave", off: "Off" };

function mondayOf(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff)).toISOString().slice(0, 10);
}

export default function Roster() {
  const { canReview } = useAuth();
  const [searchParams] = useSearchParams();
  const [weekStart, setWeekStart] = useState(() => {
    const fromQuery = searchParams.get("week");
    return mondayOf(fromQuery || new Date());
  });
  const highlightUserId = searchParams.get("user");
  const [rows, setRows] = useState([]);
  const [users, setUsers] = useState([]);

  function load() {
    api.get("/roster", { params: { weekStart } }).then((res) => setRows(res.data));
  }
  useEffect(load, [weekStart]);
  useEffect(() => { api.get("/users").then((res) => setUsers(res.data)); }, []);

  async function setDay(userId, dayKey, value) {
    const existing = rows.find((r) => r.userId?._id === userId);
    const days = existing ? { ...existing.days } : { mon: "wfh", tue: "wfh", wed: "wfh", thu: "wfh", fri: "wfh", sat: "wfh", sun: "wfh" };
    days[dayKey] = value;
    await api.put("/roster", { userId, weekStart, days });
    load();
  }

  function dayValue(userId, dayKey) {
    const existing = rows.find((r) => r.userId?._id === userId);
    if (existing?.days?.[dayKey]) return existing.days[dayKey];
    return "wfh";
  }

  return (
    <Layout title="Roster">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm text-slate-500">Week of</label>
        <input type="date" className="input w-auto" value={weekStart} onChange={(e) => setWeekStart(mondayOf(e.target.value))} />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Employee</th>
              {DAYS.map(([k, l]) => <th key={k} className="text-center px-2 py-2 font-medium">{l}</th>)}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className={`border-t border-slate-100 ${highlightUserId === u._id ? "bg-amber-50" : ""}`}>
                <td className="px-4 py-2"><div className="flex items-center gap-2"><Avatar user={u} size={6} />{u.name}</div></td>
                {DAYS.map(([k]) => (
                  <td key={k} className="px-1 py-2 text-center">
                    {canReview ? (
                      <select
                        className={`text-xs bg-transparent rounded px-1 py-0.5 border-0 ${COLORS[dayValue(u._id, k)]}`}
                        value={dayValue(u._id, k)}
                        onChange={(e) => setDay(u._id, k, e.target.value)}
                      >
                        {OPTIONS.map((o) => <option key={o} value={o}>{DAY_LABELS[o]}</option>)}
                      </select>
                    ) : (
                      <span className={`badge ${COLORS[dayValue(u._id, k)]}`}>{DAY_LABELS[dayValue(u._id, k)]}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}