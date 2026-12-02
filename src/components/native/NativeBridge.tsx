import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { App as CapApp } from "@capacitor/app";
import { SplashScreen } from "@capacitor/splash-screen";
import { toast } from "sonner";
import { isNativeApp } from "@/lib/platform";
import { completeNativeLogin } from "@/lib/googleLogin";

/**
 * Native-only glue (does nothing on the website):
 * - finishes Google login when the app is reopened via its auth-callback link
 * - Android back button goes back in the app instead of closing it
 * - hides the splash screen once React has rendered
 */
const NativeBridge = () => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isNativeApp) return;
    SplashScreen.hide().catch(() => undefined);

    const urlListener = CapApp.addListener("appUrlOpen", ({ url }) => {
      completeNativeLogin(url)
        .then(() => navigate("/", { replace: true }))
        .catch(() => toast.error("Google login complete nahi hua. Please dobara try karo."));
    });
    const backListener = CapApp.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else CapApp.exitApp();
    });

    return () => {
      urlListener.then((l) => l.remove());
      backListener.then((l) => l.remove());
    };
  }, [navigate]);

  return null;
};

export default NativeBridge;
