import { lazy, type ComponentType } from "react";
import {
  safeSessionStorageGet,
  safeSessionStorageRemove,
  safeSessionStorageSet,
} from "@/lib/browser-storage";

const RETRY_PREFIX = "glass-lazy-retry:";
const RETRYABLE_IMPORT_ERROR = /ChunkLoadError|Loading chunk .* failed|Failed to fetch dynamically imported module/i;

export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  retryId: string,
) {
  return lazy(async () => {
    const retryKey = `${RETRY_PREFIX}${retryId}`;
    const alreadyRetried = safeSessionStorageGet(retryKey) === "1";

    try {
      const module = await importer();
      safeSessionStorageRemove(retryKey);
      return module;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const shouldRetry = RETRYABLE_IMPORT_ERROR.test(message);

      if (shouldRetry && !alreadyRetried && typeof window !== "undefined") {
        safeSessionStorageSet(retryKey, "1");
        window.location.reload();
        return new Promise<never>(() => {});
      }

      safeSessionStorageRemove(retryKey);
      throw error;
    }
  });
}