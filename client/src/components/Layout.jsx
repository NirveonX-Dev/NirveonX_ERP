import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import BottomNav from "./BottomNav";
import { useBackHandler } from "../lib/back";
import { watchTables } from "../lib/stackTables";

// The screen is a fixed frame: header, scrolling content, bottom tabs. Only the
// middle scrolls, so nothing slides under the phone's status or gesture bars.
export default function Layout({ title, children, fill = false, hideNav = false }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const mainRef = useRef(null);
  useEffect(() => watchTables(mainRef.current), []);

  // Close the mobile drawer automatically whenever the user navigates
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);
  useBackHandler(sidebarOpen, () => setSidebarOpen(false));

  return (
    <div className="flex h-screen h-dvh overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <Topbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main ref={mainRef} className={`flex-1 min-h-0 ${fill ? "flex flex-col overflow-hidden" : "overflow-y-auto overscroll-contain"}`}>
          <div className={`max-w-6xl w-full mx-auto p-4 sm:p-6 ${fill ? "flex-1 min-h-0 flex flex-col" : ""}`}>{children}</div>
        </main>
        {!hideNav && <BottomNav onMore={() => setSidebarOpen(true)} />}
      </div>
    </div>
  );
}
