/**
 * Safe Supabase client accessor.
 *
 * The auto-generated client.ts throws at module-load when VITE_SUPABASE_URL
 * is missing (e.g. stale CDN builds on custom domains). This wrapper catches
 * that error so the rest of the app can degrade gracefully instead of crashing.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

let _client: SupabaseClient | null = null;
const BACKEND_URL = import.meta.env.VITE_SUPABASE_URL;
const BACKEND_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function createFallbackClient() {
  if (!BACKEND_URL || !BACKEND_PUBLISHABLE_KEY) {
    return null;
  }

  return createClient<Database>(BACKEND_URL, BACKEND_PUBLISHABLE_KEY, {
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

/** Synchronous getter — returns null until initSafeSupabase() succeeds. */
export function getSafeSupabase(): SupabaseClient | null {
  return _client;
}

/** Async initializer — safe to call multiple times. */
export async function initSafeSupabase(): Promise<SupabaseClient | null> {
  if (_client) return _client;
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    _client = supabase;
    return _client;
  } catch (e) {
    console.warn("[backend-client] Primary client init failed, using fallback if available:", e);
    _client = createFallbackClient();
    return _client;
  }
}