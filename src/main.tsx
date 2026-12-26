import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource-variable/baloo-2";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/500.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import "./index.css";
import { isNativeApp } from "@/lib/platform";

// Native app or installed PWA: pad the layout away from the notch / status bar / home bar.
if (isNativeApp || window.matchMedia?.("(display-mode: standalone)").matches) {
  document.documentElement.classList.add("app-shell");
}

createRoot(document.getElementById("root")!).render(<App />);
