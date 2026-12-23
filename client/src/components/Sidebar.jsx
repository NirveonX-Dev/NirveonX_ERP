import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useChatUnread } from "../context/ChatUnreadContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

const NAV = [
  { to: "/", label: "Dashboard", roles: null },
  { to: "/masterboard", label: "Master Board", roles: null },
  { to: "/tasks", label: "Tasks", roles: null },
  { to: "/leaves", label: "Leaves", roles: null },
  { to: "/certificates", label: "Certificates", roles: null },
  { to: "/appraisals", label: "Appraisals", roles: null },
  { to: "/assets", label: "Assets", roles: null },
  { to: "/approvals", label: "Approvals", roles: ["hr", "lead", "teamlead", "superadmin"] },
  { to: "/esupport", label: "eSupport", roles: null },
  { to: "/support247", label: "Support 24x7", roles: null },
  { to: "/leadershipline", label: "Leadership Line", roles: null },
  { to: "/roster", label: "Roster", roles: null },
  { to: "/reports", label: "Daily Reports", roles: null },
  { to: "/skillmatrix", label: "Skill Matrix", roles: null },
  { to: "/chat", label: "Team Chat", roles: null },
  { to: "/leaderboard", label: "Leaderboard", roles: null },
  { to: "/performance", label: "Team Performance", roles: ["hr", "lead", "teamlead", "superadmin"] },
  { to: "/users", label: "Users", roles: ["hr", "lead", "superadmin"] },
  { to: "/alerts", label: "App Alerts", roles: ["hr", "lead", "teamlead", "superadmin"] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { total: unreadTotal } = useChatUnread();
  const items = NAV.filter((n) => !n.roles || n.roles.includes(user?.role));

  return (
    <>
      {/* Backdrop - only rendered on mobile while the drawer is open */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`w-64 lg:w-60 max-w-[85vw] shrink-0 bg-ink text-white flex flex-col
          fixed inset-y-0 left-0 z-40 h-screen h-dvh transition-transform duration-200
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0 lg:static`}
      >
        <div className="shrink-0 px-5 py-4 lg:py-3 border-b border-white/10">
          <div className="text-lg font-bold tracking-tight">NirveonX</div>
          <div className="text-xs text-white/50">Internal ERP</div>
        </div>
        <nav className="no-scrollbar flex-1 min-h-0 overflow-y-auto py-2 px-2 space-y-0.5 lg:space-y-0">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2.5 lg:py-1 text-sm transition-colors ${
                  isActive ? "bg-white/10 text-white font-medium" : "text-white/60 hover:text-white"
                }`
              }
            >
              <span className="flex-1 truncate">{item.label}</span>
              {item.to === "/chat" && unreadTotal > 0 && (
                <span className="ml-2 inline-flex items-center justify-center min-w-[1.25rem] h-5 rounded-full bg-accent text-white text-[11px] font-semibold px-1">
                  {unreadTotal > 99 ? "99+" : unreadTotal}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="shrink-0 border-t border-white/10 p-3 flex items-center gap-3">
          <Avatar user={user} size={9} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.name}</div>
            <div className="text-xs text-white/50 truncate">{user?.title}</div>
          </div>
          <button
            aria-label="Log out"
            className="shrink-0 p-2 rounded-lg text-white/70 hover:bg-white/10"
            onClick={() => {
              if (!window.confirm("Log out of NirveonX ERP?")) return;
              logout();
              navigate("/login");
            }}
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
    </>
  );
}
