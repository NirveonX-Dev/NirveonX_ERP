// Android-only behaviour: the hardware back button walks the app's history and
// leaves the app only from the first screen.
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";

export function initNativeShell() {
  if (!Capacitor.isNativePlatform()) return;
  App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else App.exitApp();
  });
}
