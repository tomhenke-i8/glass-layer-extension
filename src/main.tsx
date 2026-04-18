import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { safeLocalStorageGet, safeLocalStorageRemove, safeLocalStorageSet } from "./lib/browser-storage";
import { installErrorTelemetry } from "./lib/error-telemetry";

// Install global error telemetry (catches unhandled errors + promise rejections)
installErrorTelemetry();

async function clearStaleBrowserCaches() {
  if (typeof window === "undefined") return;

  const CACHE_RESET_KEY = "glass-cache-reset-v5";
  const hasReset = safeLocalStorageGet(CACHE_RESET_KEY) === "1";
  if (hasReset) return false;

  let shouldReload = false;

  try {
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      shouldReload = shouldReload || registrations.length > 0;
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }

    if ("caches" in window) {
      const keys = await caches.keys();
      shouldReload = shouldReload || keys.length > 0;
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Ignore cleanup failures so app boot never breaks.
  }

  safeLocalStorageRemove("glass_public_view");
  safeLocalStorageSet(CACHE_RESET_KEY, "1");

  if (shouldReload) {
    window.location.reload();
    return true;
  }

  return false;
}

function applySavedFontPreferences() {
  const savedFontSize = safeLocalStorageGet("glass-font-size");
  if (savedFontSize === "small") document.documentElement.classList.add("font-small");
  if (savedFontSize === "large") document.documentElement.classList.add("font-large");
  if (savedFontSize === "xl") document.documentElement.classList.add("font-xl");

  const savedFontFamily = safeLocalStorageGet("glass-font-family");
  if (savedFontFamily && savedFontFamily !== "default") {
    document.documentElement.classList.add(`font-${savedFontFamily}`);
  }
}

async function bootstrap() {
  const reloadedForFreshAssets = await clearStaleBrowserCaches();
  if (reloadedForFreshAssets) return;

  applySavedFontPreferences();
  createRoot(document.getElementById("root")!).render(<App />);
}

void bootstrap();
