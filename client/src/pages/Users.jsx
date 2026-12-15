import { useEffect, useState } from "react";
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

function EndDateCell({ u }) {
  if (!isIntern(u)) return <span className="text-slate-300">—</span>;
  const end = endDateOf(u);
  const status = u.internshipStatus || "active";
  return (
    <div className="flex items-center gap-2">
      <span>{fmtDate(end) || <span className="text-slate-300">Not set</span>}</span>
      {status === "active" && isPastEnd(u) && <span className="text-[10px] font-semibold uppercase rounded bg-amber-100 text-amber-700 px-1.5 py-0.5">Due</span>}
      {status === "ended" && <span className="text-[10px] font-semibold uppercase rounded bg-emerald-100 text-emerald-700 px-1.5 py-0.5">Completed</span>}
      {status === "terminated" && <span className="text-[10px] font-semibold uppercase rounded bg-red-100 text-red-700 px-1.5 py-0.5">Terminated</span>}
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

  function renderActions(u, blocked) {
    const self = u._id === me._id;
    return (
      <div className="flex justify-end gap-2 flex-wrap">
        <button className="text-brand-600 hover:underline text-xs" onClick={() => openEdit(u)}>Edit</button>
        {!blocked && isPastEnd(u) && (
          <>
            <button className="text-emerald-700 hover:underline text-xs font-medium" onClick={() => openEnd(u)}>End internship</button>
            <button className="text-brand-600 hover:underline text-xs" onClick={() => openExtend(u)}>Extend</button>
          </>
        )}
        {!blocked && isActiveIntern(u) && !self && (
          <button className="text-red-600 hover:underline text-xs" onClick={() => handleTerminate(u)}>Terminate</button>
        )}
        {blocked ? (
          <button className="text-xs hover:underline text-emerald-600" onClick={() => toggleBlock(u)}>Unblock</button>
        ) : (
          <button className="text-xs hover:underline text-amber-600" onClick={() => toggleBlock(u)} disabled={self}>Block</button>
        )}
        <button className="text-red-600 hover:underline text-xs" onClick={() => handleDelete(u)} disabled={self}>Delete</button>
      </div>
    );
  }

  function renderTable(list, blocked) {
    return (
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead className="bg-slate-50 text-slate-500 text-xs">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Name</th>
              <th className="text-left px-4 py-2 font-medium">Username</th>
              <th className="text-left px-4 py-2 font-medium">Role</th>
              <th className="text-left px-4 py-2 font-medium">Department</th>
              <th className="text-left px-4 py-2 font-medium">Start date</th>
              <th className="text-left px-4 py-2 font-medium">End date</th>
              <th className="text-right px-4 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u._id} className={`border-t border-slate-100 ${blocked ? "opacity-70" : ""}`}>
                <td className="px-4 py-2">
                  <div className="flex items-center gap-2">
                    <Avatar user={u} size={7} />
                    <span>{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-2 text-slate-500">{u.username}</td>
                <td className="px-4 py-2 capitalize">{u.role}</td>
                <td className="px-4 py-2">{u.deptKey}</td>
                <td className="px-4 py-2 whitespace-nowrap">{fmtDate(u.joinedDate) || <span className="text-slate-300">—</span>}</td>
                <td className="px-4 py-2 whitespace-nowrap"><EndDateCell u={u} /></td>
                <td className="px-4 py-2">{renderActions(u, blocked)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-slate-400">No active employees</td></tr>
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
