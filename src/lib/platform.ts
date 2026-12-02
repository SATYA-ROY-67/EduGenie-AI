import { Capacitor } from "@capacitor/core";

/** True inside the Android / iOS app, false on the website. */
export const isNativeApp = Capacitor.isNativePlatform();

/**
 * Public website address, e.g. https://edugenie.vercel.app.
 * Used for email confirmation links and legal links, because inside the
 * native app window.location.origin is not a real website.
 */
export const SITE_URL: string =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "") ||
  (isNativeApp ? "" : window.location.origin);

/** Where Google login sends the user back to inside the native app. */
export const NATIVE_AUTH_CALLBACK = "com.edugenieai.app://auth-callback";

/** Contact email shown on the privacy and delete-account pages (optional). */
export const SUPPORT_EMAIL: string =
  (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || "satyajeetroychaudhary@gmail.com";

/** Redirect URL for email confirmation links. */
export const emailRedirectUrl = () => SITE_URL || window.location.origin;
