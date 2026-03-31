/**
 * Glass Layer — optional service-worker flags (imported before brain-handlers.js).
 * Default OpenRouter model is hard-coded in brain-handlers.js as PRIMARY_MODEL (V3.1.2 Layer Piercer).
 */
'use strict';

/** Supabase REST base (PostgREST) — same project as Edge functions. */
var GL_VTB_SUPABASE_REST_BASE = 'https://ymfmhegglhbibszrnhug.supabase.co/rest/v1';

/** PostgREST table: glass_paths — LinkedIn demo slice uses target_app + verified_status filters. */
var GL_VTB_GLASS_PATHS_TABLE = 'glass_paths';

/** VTB Vault — Edge function for Ghost Path (Sentinel handshake). */
var GL_VTB_GHOST_PATH_URL =
  'https://ymfmhegglhbibszrnhug.supabase.co/functions/v1/get-ghost-path';

/** Optional Supabase anon key for authenticated Edge calls; leave empty if the function is public. */
var GL_VTB_SUPABASE_ANON_KEY = '';
