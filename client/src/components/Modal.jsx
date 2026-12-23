import { useBackHandler } from "../lib/back";

// A bottom sheet on phones, a centred dialog on larger screens. The header and
// footer stay put while the middle scrolls.
export default function Modal({ open, onClose, title, children, footer, maxWidth = "max-w-lg" }) {
  useBackHandler(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-ink/50" onClick={onClose}>
      <div
        className={`card w-full ${maxWidth} max-h-[92%] sm:max-h-[85vh] flex flex-col rounded-b-none sm:rounded-b-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-100">
          <h3 className="font-semibold text-ink min-w-0 truncate">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="-mr-2 w-10 h-10 shrink-0 text-slate-400 hover:text-slate-700 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && <div className="shrink-0 px-5 py-3 border-t border-slate-100 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
