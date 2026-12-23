// Android-only behaviour for the hardware/gesture back button:
// close whatever is open -> otherwise go back a page -> on the home or login
// screen, press twice to leave the app.
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { closeTopOverlay } from "./back";

const EXIT_WINDOW_MS = 2000;
let lastBack = 0;

function toast(message) {
  const el = document.createElement("div");
  el.className = "exit-toast";
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), EXIT_WINDOW_MS);
}

export function handleBack(canGoBack, exit) {
  if (closeTopOverlay()) return;
  const atRoot = ["/", "/login"].includes(window.location.pathname);
  if (!atRoot) {
    if (canGoBack) window.history.back();
    else window.location.replace("/");
    return;
  }
  const now = Date.now();
  if (now - lastBack < EXIT_WINDOW_MS) return exit();
  lastBack = now;
  toast("Press back again to close");
}

export function initNativeShell() {
  if (!Capacitor.isNativePlatform()) return;
  App.addListener("backButton", ({ canGoBack }) => handleBack(canGoBack, () => App.exitApp()));
}
