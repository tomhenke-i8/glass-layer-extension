import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { safeLocalStorageGet } from "./lib/browser-storage";
import { installErrorTelemetry } from "./lib/error-telemetry";

// Install global error telemetry (catches unhandled errors + promise rejections)
installErrorTelemetry();

// Apply saved font preferences on load
const savedFontSize = safeLocalStorageGet("glass-font-size");
if (savedFontSize === "small") document.documentElement.classList.add("font-small");
if (savedFontSize === "large") document.documentElement.classList.add("font-large");
if (savedFontSize === "xl") document.documentElement.classList.add("font-xl");

const savedFontFamily = safeLocalStorageGet("glass-font-family");
if (savedFontFamily && savedFontFamily !== "default") {
  document.documentElement.classList.add(`font-${savedFontFamily}`);
}

createRoot(document.getElementById("root")!).render(<App />);

// Production service worker registration is handled by vite-plugin-pwa.
// In development, aggressively clear stale workers/caches to avoid mixed bundles.
if ("serviceWorker" in navigator && !import.meta.env.PROD) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
    .catch(() => {});

  if ("caches" in window) {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .catch(() => {});
  }
}
