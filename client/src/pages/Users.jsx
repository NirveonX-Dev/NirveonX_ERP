import { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout";
import Modal from "../components/Modal";
import Avatar from "../components/Avatar";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";

const INTERNSHIP_DAYS = 90;
const LOR_CANVA_URL = "https://www.canva.com/design/DAGujXyNYEY/keluZ85vaSMFmDNc7RSBgw/edit?continue_in_browser=true";

const todayStr = () => new Date().toISOString().slice(0, 10);

function addDays(dateStr, days) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function fmtDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

const isIntern = (u) => u.employmentType === "intern";
const isActiveIntern = (u) => isIntern(u) && (u.internshipStatus || "active") === "active";
const endDateOf = (u) => u.internshipEndDate || (isIntern(u) ? addDays(u.joinedDate, INTERNSHIP_DAYS) : "");
const isPastEnd = (u) => isActiveIntern(u) && endDateOf(u) && endDateOf(u) <= todayStr();

const EMPTY_FORM = {
  name: "", username: "", email: "", employeeId: "", contactEmail: "", whatsappNumber: "", dob: "", password: "", role: "staff", deptKey: "appdev",
  title: "", employmentType: "fulltime", joinedDate: todayStr(), internshipEndDate: "",
};

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function daysBetween(fromStr, toStr) {
  return Math.round((Date.parse(`${toStr}T00:00:00Z`) - Date.parse(`${fromStr}T00:00:00Z`)) / 86400000);
}

// ── Icons (inline, 16px, stroke) ────────────────────────────────────────────
const ICONS = {
  edit: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z",
  more: "M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  check: "M20 6 9 17l-5-5",
  extend: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 14v4M10 16h4",
  terminate: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17 8l5 5M22 8l-5 5",
  block: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2",
  unblock: "M7 11V7a5 5 0 0 1 9.9-1M5 11h14v10H5z",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
};

function Icon({ name, className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// "⋯" menu. Rendered with fixed positioning so the table's horizontal scroll
// container doesn't clip it; closes on outside click, Escape or scroll.
function RowMenu({ items }) {
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!pos) return undefined;
    const close = (e) => {
      if (e.type === "keydown" && e.key !== "Escape") return;
      if (e.type === "mousedown" && (menuRef.current?.contains(e.target) || btnRef.current?.contains(e.target))) return;
      setPos(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  if (!items.length) return <span className="w-8" />;

  function toggle() {
    if (pos) return setPos(null);
    const r = btnRef.current.getBoundingClientRect();
    const menuHeight = items.length * 36 + 12;
    const openUp = r.bottom + menuHeight > window.innerHeight - 8;
    setPos({ right: window.innerWidth - r.right, top: openUp ? r.top - menuHeight - 4 : r.bottom + 4 });
  }

  return (
    <>
      <button ref={btnRef} type="button" onClick={toggle} aria-label="More actions" aria-haspopup="menu" aria-expanded={!!pos}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors ${pos ? "bg-slate-100 text-ink" : "text-slate-500 hover:bg-slate-100 hover:text-ink"}`}>
        <Icon name="more" />
      </button>
      {pos && (
        <div ref={menuRef} role="menu" style={{ position: "fixed", top: pos.top, right: pos.right }}
          className="z-50 min-w-[176px] rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg">
          {items.map((it, i) => (
            <div key={it.label}>
              {it.separatorBefore && i > 0 && <div className="my-1 border-t border-slate-100" />}
              <button type="button" role="menuitem" onClick={() => { setPos(null); it.onClick(); }}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors ${it.danger ? "text-red-600 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50"}`}>
                <Icon name={it.icon} className="w-4 h-4 shrink-0 opacity-80" />
                {it.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// One column for both dates: "11 Sept 2026 → 10 Dec 2026" plus a status line
// for interns; just the start date for everyone else.
function DatesCell({ u }) {
  const start = fmtDate(u.joinedDate);
  if (!isIntern(u)) {
    return start ? <span className="text-slate-600">Joined {start}</span> : <span className="text-slate-300">—</span>;
  }
  const end = endDateOf(u);
  const status = u.internshipStatus || "active";
  if (!end) return <span className="text-slate-600">{start || "—"} <span className="text-slate-300">→ not set</span></span>;
  let sub = null;
  if (status === "ended") sub = <span className="badge bg-emerald-50 text-emerald-700">Completed</span>;
  else if (status === "terminated") sub = <span className="badge bg-red-50 text-red-700">Terminated</span>;
  else if (!u.isBlocked) {
    const left = daysBetween(todayStr(), end);
    if (left < 0) sub = <span className="badge bg-amber-50 text-amber-700">{-left} day{left === -1 ? "" : "s"} overdue</span>;
    else if (left === 0) sub = <span className="badge bg-amber-50 text-amber-700">Ends today</span>;
    else sub = <span className="text-xs text-slate-400">in {left} day{left === 1 ? "" : "s"}</span>;
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="text-slate-700">
        {start || "—"} <span className="text-slate-300">→</span> {fmtDate(end)}
      </span>
      {sub}
    </div>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [depts, setDepts] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Lifecycle dialogs
  const [extendFor, setExtendFor] = useState(null);
  const [extendDays, setExtendDays] = useState("30");
  const [endFor, setEndFor] = useState(null);
  const [endOpts, setEndOpts] = useState({ issueCoc: true, issueLor: false, lorFile: null });
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const activeUsers = users.filter((u) => !u.isBlocked);
  const blockedUsers = users.filter((u) => u.isBlocked);

  // Mirrors the server's COC role: the user's Title, else "<Department> Intern".
  function cocRole(u) {
    const title = (u.title || "").trim();
    if (title) return title;
    const dept = depts.find((d) => d.key === u.deptKey);
    return dept ? `${dept.name} Intern` : "Intern";
  }

  function load() {
    api.get("/users").then((res) => setUsers(res.data));
  }

  useEffect(() => {
    load();
    api.get("/departments").then((res) => setDepts(res.data));
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, joinedDate: todayStr() });
    setError("");
    setOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({ ...u, password: "", internshipEndDate: endDateOf(u) });
    setError("");
    setOpen(true);
  }

  // Changing the start date (or switching to intern) recalculates the end date.
  function setStartDate(joinedDate) {
    setForm((f) => ({ ...f, joinedDate, internshipEndDate: f.employmentType === "intern" ? addDays(joinedDate, INTERNSHIP_DAYS) : f.internshipEndDate }));
  }

  function setEmploymentType(employmentType) {
    setForm((f) => ({
      ...f,
      employmentType,
      internshipEndDate: employmentType === "intern" ? f.internshipEndDate || addDays(f.joinedDate, INTERNSHIP_DAYS) : f.internshipEndDate,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const body = { ...form };
      // Blank means "leave as-is" / "not assigned yet" - never send an empty
      // string, since that would collide with every other blank employeeId
      // against the unique index once a second person is also left blank.
      if (!body.employeeId || !body.employeeId.trim()) delete body.employeeId;
      if (editing) {
        if (!body.password) delete body.password;
        await api.put(`/users/${editing._id}`, body);
      } else {
        await api.post("/users", body);
      }
      setOpen(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong");
    }
  }

  async function toggleBlock(u) {
    if (u._id === me._id) return;
    if (!confirm(`${u.isBlocked ? "Unblock" : "Block"} ${u.name}?`)) return;
    await api.patch(`/users/${u._id}/block`, { isBlocked: !u.isBlocked });
    load();
  }

  async function handleDelete(u) {
    if (!confirm(`Delete ${u.name}? This can't be undone.`)) return;
    await api.delete(`/users/${u._id}`);
    load();
  }

  async function handleTerminate(u) {
    if (!confirm(`Terminate ${u.name}'s internship?\n\nThey lose ERP access immediately and are emailed a termination notice.`)) return;
    try {
      const { data } = await api.post(`/users/${u._id}/terminate`);
      setNotice(data.mail?.ok
        ? `${u.name} was terminated and notified by email.`
        : `${u.name} was terminated, but the email didn't send: ${data.mail?.error || "unknown error"}`);
      load();
    } catch (err) {
      alert(err.response?.data?.error || "Couldn't terminate");
    }
  }

  function openExtend(u) {
    setExtendFor(u);
    setExtendDays("30");
    setDialogError("");
  }

  async function submitExtend(e) {
    e.preventDefault();
    const days = Number(extendDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setDialogError("Enter a whole number of days between 1 and 365");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post(`/users/${extendFor._id}/extend`, { days });
      setNotice(`${extendFor.name}'s internship now ends on ${fmtDate(data.user.internshipEndDate)}.`);
      setExtendFor(null);
      load();
    } catch (err) {
      setDialogError(err.response?.data?.error || "Couldn't extend");
    } finally {
      setBusy(false);
    }
  }

  function openEnd(u) {
    setEndFor(u);
    setEndOpts({ issueCoc: true, issueLor: false, lorFile: null });
    setDialogError("");
  }

  async function submitEnd(e) {
    e.preventDefault();
    setDialogError("");
    const { issueCoc, issueLor, lorFile } = endOpts;
    if (issueLor && !lorFile) {
      setDialogError("Upload the LOR PDF, or untick Issue LOR");
      return;
    }
    if (lorFile && lorFile.type !== "application/pdf") {
      setDialogError("The LOR must be a PDF file");
      return;
    }
    setBusy(true);
    try {
      const body = { issueCoc, issueLor };
      if (issueLor) body.lorPdf = await readFileAsBase64(lorFile);
      await api.post(`/users/${endFor._id}/end`, body);
      const sent = [issueCoc && "COC", issueLor && "LOR"].filter(Boolean).join(" and ");
      setNotice(sent ? `${endFor.name}'s internship ended. ${sent} emailed to them.` : `${endFor.name}'s internship ended.`);
      setEndFor(null);
      load();
    } catch (err) {
      setDialogError(err.response?.data?.error || "Couldn't end the internship");
    } finally {
      setBusy(false);
    }
  }

  // Actions per row:
  //  - intern past their end date: End internship, Extend, Edit, ⋯ Delete
  //    (no Terminate/Block - the internship is over, it gets ended instead)
  //  - active intern: Edit, ⋯ Terminate, Block, Delete
  //  - everyone else: Edit, ⋯ Block, Delete;  blocked rows: Edit, ⋯ Unblock, Delete
  function renderActions(u, blocked) {
    const self = u._id === me._id;
    const due = !blocked && isPastEnd(u);
    const menu = [];
    if (!blocked && !due && isActiveIntern(u) && !self) {
      menu.push({ label: "Terminate internship", icon: "terminate", danger: true, onClick: () => handleTerminate(u) });
    }
    if (blocked) menu.push({ label: "Unblock", icon: "unblock", onClick: () => toggleBlock(u) });
    else if (!due && !self) menu.push({ label: "Block access", icon: "block", onClick: () => toggleBlock(u) });
    if (!self) menu.push({ label: "Delete user", icon: "trash", danger: true, separatorBefore: true, onClick: () => handleDelete(u) });

    return (
      <div className="flex items-center justify-end gap-1.5">
        {due && (
          <>
            <button type="button" onClick={() => openEnd(u)}
              className="inline-flex items-center gap-1.5 h-8 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 transition-colors">
              <Icon name="check" className="w-3.5 h-3.5" /> End internship
            </button>
            <button type="button" onClick={() => openExtend(u)}
              className="inline-flex items-center gap-1.5 h-8 rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors">
              <Icon name="extend" className="w-3.5 h-3.5" /> Extend
            </button>
          </>
        )}
        <button type="button" onClick={() => openEdit(u)} aria-label={`Edit ${u.name}`} title="Edit"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100 hover:text-ink transition-colors">
          <Icon name="edit" />
        </button>
        <RowMenu items={menu} />
      </div>
    );
  }

  const ROLE_LABELS = { staff: "Staff", teamlead: "Team Lead", hr: "HR", lead: "Leadership", superadmin: "Super Admin" };
  const TYPE_LABELS = { fulltime: "Full-time", intern: "Intern", contractor: "Contractor" };
  const deptName = (key) => depts.find((d) => d.key === key)?.name || key;

  function renderTable(list, blocked) {
    return (
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-400">
              <th className="text-left px-4 py-3 font-medium">Name</th>
              <th className="text-left px-3 py-3 font-medium">Role</th>
              <th className="text-left px-3 py-3 font-medium">Department</th>
              <th className="text-left px-3 py-3 font-medium">Start → end date</th>
              <th className="text-right pl-3 pr-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u._id} className={`border-t border-slate-100 align-middle transition-colors hover:bg-slate-50/60 ${blocked ? "text-slate-500" : ""}`}>
                <td className="px-4 py-3 max-w-[210px]">
                  <div className="flex items-center gap-3">
                    <Avatar user={u} size={8} />
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">{u.name}</div>
                      <div className="text-xs text-slate-400 truncate">@{u.username}{u.title ? ` · ${u.title}` : ""}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span className="text-slate-700 whitespace-nowrap">{ROLE_LABELS[u.role] || u.role}</span>
                    {u.employmentType && u.employmentType !== "fulltime" && (
                      <span className="badge bg-brand-50 text-brand-700">{TYPE_LABELS[u.employmentType]}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-600">{deptName(u.deptKey)}</td>
                <td className="px-3 py-3 whitespace-nowrap"><DatesCell u={u} /></td>
                <td className="pl-3 pr-4 py-3 whitespace-nowrap w-px">{renderActions(u, blocked)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No active employees</td></tr>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <Layout title="Users">
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={openCreate}>Add user</button>
      </div>
      {notice && (
        <div className="mb-4 rounded-md bg-emerald-50 text-emerald-800 text-sm px-3 py-2 flex justify-between gap-3">
          <span>{notice}</span>
          <button className="text-emerald-700" onClick={() => setNotice("")} aria-label="Dismiss">&times;</button>
        </div>
      )}
      {renderTable(activeUsers, false)}

      {blockedUsers.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-1">Previously Worked Employees</h2>
          <p className="text-xs text-slate-400 mb-3">Blocked, ended or terminated accounts, no longer able to log in to the ERP.</p>
          {renderTable(blockedUsers, true)}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit user" : "Add user"}>
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="rounded-md bg-red-50 text-red-700 text-sm px-3 py-2">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Full name</label>
              <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Username</label>
              <input className="input" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
            <div>
              <label className="label">Employee ID (optional)</label>
              <input className="input" placeholder="e.g. EMP001" value={form.employeeId || ""} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
            </div>
            <div>
              <label className="label">Email (login)</label>
              <input type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Contact email</label>
              <input type="email" className="input" value={form.contactEmail || ""} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
            </div>
            <div>
              <label className="label">WhatsApp number</label>
              <input type="tel" className="input" placeholder="e.g. +91 98765 43210" value={form.whatsappNumber || ""} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} />
            </div>
            <div>
              <label className="label">Date of birth</label>
              <input type="date" className="input" value={form.dob || ""} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </div>
            <div>
              <label className="label">{editing ? "New password (optional)" : "Password"}</label>
              <input type="password" className="input" required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div>
              <label className="label">Title</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="staff">Staff</option>
                <option value="teamlead">Team Lead</option>
                <option value="hr">HR</option>
                <option value="lead">Leadership</option>
                <option value="superadmin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="label">Department</label>
              <select className="input" value={form.deptKey} onChange={(e) => setForm({ ...form, deptKey: e.target.value })}>
                {depts.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Employment type</label>
              <select className="input" value={form.employmentType} onChange={(e) => setEmploymentType(e.target.value)}>
                <option value="fulltime">Full-time</option>
                <option value="intern">Intern</option>
                <option value="contractor">Contractor</option>
              </select>
            </div>
            <div>
              <label className="label">{form.employmentType === "intern" ? "Internship start date" : "Start date"}</label>
              <input type="date" className="input" value={form.joinedDate || ""} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            {form.employmentType === "intern" && (
              <div>
                <label className="label">Internship end date</label>
                <input type="date" className="input" value={form.internshipEndDate || ""} onChange={(e) => setForm({ ...form, internshipEndDate: e.target.value })} />
                <p className="text-[11px] text-slate-400 mt-1">Set to {INTERNSHIP_DAYS} days after the start date; change it if needed.</p>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary">{editing ? "Save changes" : "Create user"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!extendFor} onClose={() => !busy && setExtendFor(null)} title={`Extend internship${extendFor ? ` · ${extendFor.name}` : ""}`} maxWidth="max-w-sm">
        {extendFor && (
          <form onSubmit={submitExtend} className="space-y-3">
            {dialogError && <div className="rounded-md bg-red-50 text-red-700 text-sm px-3 py-2">{dialogError}</div>}
            <p className="text-sm text-slate-600">Currently ends on <b>{fmtDate(endDateOf(extendFor))}</b>.</p>
            <div>
              <label className="label">Extend by (days)</label>
              <input type="number" min="1" max="365" step="1" className="input" required value={extendDays}
                onChange={(e) => { setExtendDays(e.target.value); setDialogError(""); }} />
              {Number(extendDays) > 0 && (
                <p className="text-xs text-slate-500 mt-1">New end date: {fmtDate(addDays(endDateOf(extendFor), Number(extendDays)))}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setExtendFor(null)} disabled={busy}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Extending…" : "Extend"}</button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!endFor} onClose={() => !busy && setEndFor(null)} title={`End internship${endFor ? ` · ${endFor.name}` : ""}`}>
        {endFor && (
          <form onSubmit={submitEnd} className="space-y-4">
            {dialogError && <div className="rounded-md bg-red-50 text-red-700 text-sm px-3 py-2">{dialogError}</div>}
            <p className="text-sm text-slate-600">
              {fmtDate(endFor.joinedDate)} – {fmtDate(endDateOf(endFor))}. Ending moves {endFor.name} to Previously Worked Employees and removes ERP access.
            </p>

            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5" checked={endOpts.issueCoc}
                onChange={(e) => setEndOpts({ ...endOpts, issueCoc: e.target.checked })} />
              <span>
                <b>Issue COC</b>
                <span className="block text-xs text-slate-500">
                  Certificate of Completion, generated automatically. Role on it: <b>{cocRole(endFor)}</b>
                  {!(endFor.title || "").trim() && " (set a Title on the user to change it)"}
                </span>
              </span>
            </label>

            <div>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-0.5" checked={endOpts.issueLor}
                  onChange={(e) => setEndOpts({ ...endOpts, issueLor: e.target.checked })} />
                <span>
                  <b>Issue LOR</b>
                  <span className="block text-xs text-slate-500">Letter of Recommendation, uploaded as a PDF.</span>
                </span>
              </label>
              {endOpts.issueLor && (
                <div className="mt-2 ml-6 space-y-1">
                  <input type="file" accept="application/pdf" className="block text-sm"
                    onChange={(e) => { setEndOpts({ ...endOpts, lorFile: e.target.files?.[0] || null }); setDialogError(""); }} />
                  <a href={LOR_CANVA_URL} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 hover:underline">
                    Create LOR here
                  </a>
                </div>
              )}
            </div>

            {(endOpts.issueCoc || endOpts.issueLor) && (
              <p className="text-xs text-slate-500">
                Emailed to {[endFor.email, endFor.contactEmail].filter(Boolean).join(" and ")} as{" "}
                {[endOpts.issueCoc && "COC", endOpts.issueLor && "LOR"].filter(Boolean)
                  .map((t) => `${endFor.name.trim().replace(/\s+/g, "_")}_${t}.pdf`).join(", ")}.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setEndFor(null)} disabled={busy}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Sending…" : endOpts.issueCoc || endOpts.issueLor ? "End and send" : "End internship"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </Layout>
  );
}
