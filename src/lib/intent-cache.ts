// Glass AI — Proactive Intent Cache
// IndexedDB-based cache for predicted user intents
// Enables sub-100ms response by pre-caching predictions per window context

const DB_NAME = "glassai_intent_cache";
const STORE_NAME = "predictions";
const DB_VERSION = 1;
const MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes TTL per prediction

export interface PredictedIntent {
  intent: string;
  confidence: number;
  guidance_preview: string;
  category: "navigation" | "configuration" | "creation" | "troubleshooting" | "learning";
}

export interface CachedPrediction {
  windowKey: string;
  intents: PredictedIntent[];
  predictedAt: string;
  cachedAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "windowKey" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getCachedPrediction(windowKey: string): Promise<CachedPrediction | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(windowKey);
      req.onsuccess = () => {
        const result = req.result as CachedPrediction | undefined;
        if (result && Date.now() - result.cachedAt < MAX_AGE_MS) {
          resolve(result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function cachePrediction(prediction: CachedPrediction): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({ ...prediction, cachedAt: Date.now() });
  } catch {
    // Silent fail — cache is optional
  }
}

export async function clearExpiredPredictions(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const entry = cursor.value as CachedPrediction;
        if (Date.now() - entry.cachedAt > MAX_AGE_MS) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
  } catch {
    // Silent fail
  }
}
