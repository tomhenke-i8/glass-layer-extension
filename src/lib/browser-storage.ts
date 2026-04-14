const canUseWindow = typeof window !== "undefined";

export function safeLocalStorageGet(key: string): string | null {
  try {
    return canUseWindow ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function safeLocalStorageSet(key: string, value: string) {
  try {
    if (canUseWindow) window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage failures so UI never crashes.
  }
}

export function safeLocalStorageRemove(key: string) {
  try {
    if (canUseWindow) window.localStorage.removeItem(key);
  } catch {
    // Ignore storage failures so UI never crashes.
  }
}

export function safeSessionStorageGet(key: string): string | null {
  try {
    return canUseWindow ? window.sessionStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function safeSessionStorageSet(key: string, value: string) {
  try {
    if (canUseWindow) window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage failures so UI never crashes.
  }
}

export function safeSessionStorageRemove(key: string) {
  try {
    if (canUseWindow) window.sessionStorage.removeItem(key);
  } catch {
    // Ignore storage failures so UI never crashes.
  }
}