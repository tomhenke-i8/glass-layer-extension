// Glass AI — Desktop Bridge
// React-side hooks for communicating with the Tauri native layer
// These only activate when running inside the Tauri desktop app
// Note: @tauri-apps/api is only available in the desktop build, not in web

export function isDesktopApp(): boolean {
  return typeof window !== "undefined" && "__TAURI__" in window;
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
