import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { installErrorTelemetry } from "./lib/error-telemetry";

// Install global error telemetry (catches unhandled errors + promise rejections)
installErrorTelemetry();

// Apply saved font size preference on load
const savedFontSize = localStorage.getItem("glass-font-size");
if (savedFontSize === "small") document.documentElement.classList.add("font-small");
if (savedFontSize === "large") document.documentElement.classList.add("font-large");

createRoot(document.getElementById("root")!).render(<App />);

// Service worker: only register in production.
// In development, aggressively clear stale workers/caches to avoid mixed bundles.
if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  } else {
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
}
