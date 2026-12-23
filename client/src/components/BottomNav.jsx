import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { useChatUnread } from "../context/ChatUnreadContext";
import Icon from "./Icon";

const TABS = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/tasks", label: "Tasks", icon: "tasks" },
  { to: "/chat", label: "Chat", icon: "chat" },
  { to: "/leaves", label: "Leaves", icon: "leave" },
];

const isTyping = (el) => el?.matches?.("textarea, input:not([type=checkbox]):not([type=radio])");

export default function BottomNav({ onMore }) {
  const { total } = useChatUnread();
  // Hidden while the keyboard is up, to leave room for what you're typing.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const on = (e) => setTyping(isTyping(e.target) && window.matchMedia("(pointer: coarse)").matches);
    const off = () => setTyping(false);
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => {
      document.removeEventListener("focusin", on);
      document.removeEventListener("focusout", off);
    };
  }, []);
  if (typing) return null;

  const cls = "relative flex-1 flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium";
  return (
    <nav className="lg:hidden shrink-0 flex bg-white border-t border-slate-200">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === "/"} className={({ isActive }) => `${cls} ${isActive ? "text-brand-600" : "text-slate-500"}`}>
          {({ isActive }) => (
            <>
              <span className={`px-4 py-0.5 rounded-full ${isActive ? "bg-brand-100" : ""}`}><Icon name={t.icon} /></span>
              {t.label}
              {t.to === "/chat" && total > 0 && (
                <span className="absolute top-1 left-1/2 ml-2 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-accent text-white text-[10px] font-semibold flex items-center justify-center">
                  {total > 99 ? "99+" : total}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} className={`${cls} text-slate-500`}>
        <span className="px-4 py-0.5"><Icon name="more" /></span>
        More
      </button>
    </nav>
  );
}
