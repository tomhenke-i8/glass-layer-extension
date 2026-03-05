// Glass AI — Desktop Bridge
// React-side hooks for communicating with the Tauri native layer
// These only activate when running inside the Tauri desktop app
// Note: @tauri-apps/api is only available in the desktop build, not in web

export function isDesktopApp(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI__" in window || "__TAURI_INTERNALS__" in window)
  );
}

export async function getPlatformInfo(): Promise<{
  platform: string;
  arch: string;
  version: string;
  mode: string;
} | null> {
  if (!isDesktopApp()) return null;
  try {
    // Dynamic import — only resolves in Tauri runtime
    const tauriCore = (window as any).__TAURI__?.core;
    if (!tauriCore?.invoke) return null;
    return await tauriCore.invoke("get_platform_info");
  } catch {
    return null;
  }
}

export async function sendDesktopNotification(title: string, body: string): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const tauriCore = (window as any).__TAURI__?.core;
    if (tauriCore?.invoke) {
      await tauriCore.invoke("notify_user", { title, body });
    }
  } catch {
    // Fallback to browser notification
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  }
}

export function onCompanionToggle(callback: () => void): (() => void) | null {
  if (!isDesktopApp()) return null;
  const tauriEvent = (window as any).__TAURI__?.event;
  if (!tauriEvent?.listen) return null;

  let unlisten: (() => void) | null = null;
  tauriEvent.listen("toggle-companion", callback).then((fn: () => void) => {
    unlisten = fn;
  });
  return () => unlisten?.();
}

export function onGenerateReport(callback: () => void): (() => void) | null {
  if (!isDesktopApp()) return null;
  const tauriEvent = (window as any).__TAURI__?.event;
  if (!tauriEvent?.listen) return null;

  let unlisten: (() => void) | null = null;
  tauriEvent.listen("generate-report", callback).then((fn: () => void) => {
    unlisten = fn;
  });
  return () => unlisten?.();
}

// ── Phase 2: Screen Capture ──────────────────────────────────────────

export interface ScreenCaptureResult {
  base64Png: string;
}

/**
 * Capture a screenshot of the entire screen or a specific window.
 * Returns base64-encoded PNG for Vision AI analysis.
 */
export async function captureScreen(windowTitle?: string): Promise<ScreenCaptureResult | null> {
  if (!isDesktopApp()) return null;
  try {
    const tauriCore = (window as any).__TAURI__?.core;
    if (!tauriCore?.invoke) return null;
    const base64Png = await tauriCore.invoke("capture_screen", {
      windowTitle: windowTitle ?? null,
    });
    return { base64Png };
  } catch (e) {
    console.warn("[Glass AI Desktop] Screen capture not available:", e);
    return null;
  }
}

// ── Phase 3: Active Window Detection ─────────────────────────────────

export interface ActiveWindowInfo {
  title: string;
  processName: string;
  pid: number;
}

/**
 * Get info about the currently focused window on the user's OS.
 * Enables contextual guidance for non-browser apps (e.g., Windows Settings).
 */
export async function getActiveWindow(): Promise<ActiveWindowInfo | null> {
  if (!isDesktopApp()) return null;
  try {
    const tauriCore = (window as any).__TAURI__?.core;
    if (!tauriCore?.invoke) return null;
    return await tauriCore.invoke("get_active_window");
  } catch (e) {
    console.warn("[Glass AI Desktop] Active window detection not available:", e);
    return null;
  }
}
