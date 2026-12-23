import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useChatUnread } from "../context/ChatUnreadContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

const NAV = [
  { to: "/", icon: "home", label: "Dashboard", roles: null },
  { to: "/masterboard", icon: "board", label: "Master Board", roles: null },
  { to: "/tasks", icon: "tasks", label: "Tasks", roles: null },
  { to: "/leaves", icon: "leave", label: "Leaves", roles: null },
  { to: "/certificates", icon: "award", label: "Certificates", roles: null },
  { to: "/appraisals", icon: "star", label: "Appraisals", roles: null },
  { to: "/assets", icon: "box", label: "Assets", roles: null },
  { to: "/approvals", icon: "check", label: "Approvals", roles: ["hr", "lead", "teamlead", "superadmin"] },
  { to: "/esupport", icon: "help", label: "eSupport", roles: null },
  { to: "/support247", icon: "clock", label: "Support 24x7", roles: null },
  { to: "/leadershipline", icon: "send", label: "Leadership Line", roles: null },
  { to: "/roster", icon: "grid", label: "Roster", roles: null },
  { to: "/reports", icon: "report", label: "Daily Reports", roles: null },
  { to: "/skillmatrix", icon: "chart", label: "Skill Matrix", roles: null },
  { to: "/chat", icon: "chat", label: "Team Chat", roles: null },
  { to: "/leaderboard", icon: "award", label: "Leaderboard", roles: null },
  { to: "/performance", icon: "chart", label: "Team Performance", roles: ["hr", "lead", "teamlead", "superadmin"] },
  { to: "/users", icon: "users", label: "Users", roles: ["hr", "lead", "superadmin"] },
  { to: "/alerts", icon: "bell", label: "App Alerts", roles: ["hr", "lead", "teamlead", "superadmin"] },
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
                `flex items-center gap-3 rounded-lg px-3 py-2.5 lg:py-1 text-sm transition-colors ${
                  isActive ? "bg-brand-600 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon name={item.icon} className="w-[18px] h-[18px] shrink-0" />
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
