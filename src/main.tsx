import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { isNativeApp } from "@/lib/platform";

// Native app or installed PWA: pad the layout away from the notch / status bar / home bar.
if (isNativeApp || window.matchMedia?.("(display-mode: standalone)").matches) {
  document.documentElement.classList.add("app-shell");
}

createRoot(document.getElementById("root")!).render(<App />);
