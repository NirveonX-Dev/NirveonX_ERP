// Push notifications inside the Android app (Capacitor). Android WebViews have
// no web push, so the app uses native FCM: same backend endpoint, same
// Firebase project, same nx_push_token bookkeeping as the web version.
import { PushNotifications } from "@capacitor/push-notifications";
import api from "./api";

// False when the APK was built without android/app/google-services.json -
// calling register() then would crash the app.
const ENABLED = import.meta.env.VITE_NATIVE_PUSH === "true";

let listening = false;

async function listen() {
  if (listening) return;
  listening = true;

  await PushNotifications.addListener("registration", async ({ value }) => {
    try {
      localStorage.setItem("nx_push_token", value);
      await api.post("/notifications/register-device", { token: value });
    } catch (err) {
      console.warn("Saving the push token failed:", err.message);
    }
  });
  await PushNotifications.addListener("registrationError", (err) => {
    console.warn("Push registration failed:", err.error);
  });
  // Tapping a notification opens the screen it is about.
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const url = notification.data?.url;
    if (url && url.startsWith("/") && url !== window.location.pathname) window.location.assign(url);
  });
}

export async function setupNativePush() {
  try {
    if (!ENABLED) return;
    await listen();
    let { receive } = await PushNotifications.checkPermissions();
    if (receive === "prompt" || receive === "prompt-with-rationale") {
      ({ receive } = await PushNotifications.requestPermissions());
    }
    if (receive !== "granted") return;
    await PushNotifications.register();
  } catch (err) {
    // Never let push setup break login or the rest of the app
    console.warn("Push notification setup skipped:", err.message);
  }
}
