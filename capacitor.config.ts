import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Native app (Android + iOS) config.
 * appId is permanent once the app is published on Play Store / App Store,
 * so change it now (before the first upload) if you want a different one.
 */
const config: CapacitorConfig = {
  appId: "com.edugenieai.app",
  appName: "EduGenie AI",
  webDir: "dist",
  ios: {
    // The web layer draws edge to edge; safe areas are handled in CSS (see index.css).
    contentInset: "never",
  },
  plugins: {
    SystemBars: {
      // Edge to edge on Android too, with --safe-area-inset-* CSS variables injected.
      insetsHandling: "css",
      initialViewportFitValueHint: "cover",
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#6d4cf2",
      showSpinner: false,
    },
  },
};

export default config;
