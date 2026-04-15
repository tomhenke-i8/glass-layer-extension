/**
 * Safe Supabase client accessor.
 *
 * The auto-generated client.ts throws at module-load when VITE_SUPABASE_URL
 * is missing (e.g. stale CDN builds on custom domains). This wrapper catches
 * that error so the rest of the app can degrade gracefully instead of crashing.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

/** Synchronous getter — returns null until initSafeSupabase() succeeds. */
export function getSafeSupabase(): SupabaseClient | null {
  return _client;
}

/** Async initializer — safe to call multiple times. */
export async function initSafeSupabase(): Promise<SupabaseClient | null> {
  if (_client) return _client;
  _initAttempted = true;
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    _client = supabase;
    return _client;
  } catch (e) {
    console.warn("[safe-supabase] Client init failed:", e);
    return null;
  }
}