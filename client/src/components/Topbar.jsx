import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

export default function Topbar({ title, onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="h-14 lg:h-16 shrink-0 border-b border-slate-200 bg-white flex items-center justify-between px-4 sm:px-6 gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <button onClick={onMenuClick} aria-label="Open menu" className="lg:hidden shrink-0 -ml-2 p-2 rounded-lg text-slate-600 active:bg-slate-100">
          <Icon name="more" />
        </button>
        <h1 className="text-lg font-semibold text-ink truncate">{title}</h1>
      </div>
      <button type="button" onClick={onMenuClick} aria-label="Your account" className="flex items-center gap-3 shrink-0">
        <span className="text-right hidden sm:block">
          <span className="block text-sm font-medium leading-tight">{user?.name}</span>
          <span className="block text-xs text-slate-400 leading-tight">{user?.title}</span>
        </span>
        <Avatar user={user} size={9} />
      </button>
    </header>
  );
}
