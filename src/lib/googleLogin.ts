import { Browser } from "@capacitor/browser";
import { supabase } from "@/integrations/supabase/client";
import { isNativeApp, NATIVE_AUTH_CALLBACK } from "@/lib/platform";

/**
 * Website: normal redirect to Google and back.
 * Native app: open Google in the in-app browser (Custom Tab / Safari view);
 * Google sends the user back to com.edugenieai.app://auth-callback, which
 * NativeBridge turns into a session.
 */
export async function signInWithGoogle(): Promise<{ error: Error | null }> {
  if (!isNativeApp) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return { error };
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: NATIVE_AUTH_CALLBACK, skipBrowserRedirect: true },
  });
  if (error || !data?.url) return { error: error ?? new Error("Could not start Google login.") };
  await Browser.open({ url: data.url, presentationStyle: "popover" });
  return { error: null };
}

/** Finish a login that came back to the app through the auth-callback link. */
export async function completeNativeLogin(url: string): Promise<void> {
  if (!url.startsWith(NATIVE_AUTH_CALLBACK)) return;
  await Browser.close().catch(() => undefined);

  const parsed = new URL(url.replace(NATIVE_AUTH_CALLBACK, "https://callback.local"));
  const code = parsed.searchParams.get("code");
  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
    return;
  }
  // Fallback for the implicit flow: tokens arrive in the hash.
  const hash = new URLSearchParams(parsed.hash.replace(/^#/, ""));
  const access_token = hash.get("access_token");
  const refresh_token = hash.get("refresh_token");
  if (access_token && refresh_token) {
    await supabase.auth.setSession({ access_token, refresh_token });
  }
}
