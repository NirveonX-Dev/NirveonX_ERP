// One entry point for push notifications: native FCM in the Android app,
// web push (service worker) in a browser.
import { Capacitor } from "@capacitor/core";
import { setupPushNotifications as setupWebPush } from "./webPush";
import { setupNativePush } from "./nativePush";

export { teardownPushNotifications } from "./webPush";

export function setupPushNotifications() {
  return Capacitor.isNativePlatform() ? setupNativePush() : setupWebPush();
}
