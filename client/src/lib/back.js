// Anything that sits on top of a page (drawer, modal, side panel, open chat)
// registers here, so Android's back button closes it before leaving the page.
import { useEffect, useRef } from "react";

const stack = [];

export function useBackHandler(active, onBack) {
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return;
    const entry = () => latest.current();
    stack.push(entry);
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
    };
  }, [active]);
}

export function closeTopOverlay() {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top();
  return true;
}
