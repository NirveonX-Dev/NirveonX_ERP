// Small inline line icons (24px grid), so the app needs no icon package.
const PATHS = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  chat: "M21 12a8 8 0 01-8 8H4l2-3a8 8 0 1115-5z",
  leave: "M5 5h14a1 1 0 011 1v14H4V6a1 1 0 011-1zM4 10h16M8 3v4M16 3v4",
  more: "M4 6h16M4 12h16M4 18h16",
  logout: "M9 3H5v18h4M16 17l5-5-5-5M21 12H9",
  arrow: "M9 6l6 6-6 6",
};

export default function Icon({ name, className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
