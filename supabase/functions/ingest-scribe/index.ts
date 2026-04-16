import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { generateEmbedding, buildEmbeddingText } from "../_shared/generate-embedding.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Glass AI Scribe Ingest Endpoint
 * 
 * Accepts structured session observations from the Glass AI extension's
 * passive observer mode and stores them in shared_memory for cross-project
 * ecosystem reporting.
 * 
 * Payload shape:
 * {
 *   observations: [{
 *     project_name: string,       // e.g. "Glass AI", "PortalHub"
 *     event_type: "code_change" | "conversation" | "navigation" | "intent" | "summary",
 *     payload: {
 *       url: string,
 *       title: string,
 *       description: string,      // what happened
 *       changes?: string[],       // files or elements changed
 *       cross_project_tags?: string[], // other projects affected
 *       confidence: number,       // 0-1
 *     },
 *     timestamp?: string
 *   }]
 * }
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Auth — support both JWT and API key
    const authHeader = req.headers.get("authorization") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { observations } = body;

    if (!Array.isArray(observations) || observations.length === 0) {
      return new Response(JSON.stringify({ ingested: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let ingested = 0;
    for (const obs of observations.slice(0, 100)) {
      // Accept source_app from each observation (v9.31+), default to legacy value
      const sourceApp = obs.source_app || "glassai-extension";

      const payload = {
        project_name: obs.project_name || "unknown",
        url: obs.payload?.url || "",
        title: obs.payload?.title || "",
        description: obs.payload?.description || "",
        changes: obs.payload?.changes || [],
        cross_project_tags: obs.payload?.cross_project_tags || [],
        confidence: obs.payload?.confidence ?? 1,
      };

      // Generate a simple hash for dedup
      const hashInput = `${user.id}:glassai-scribe:${obs.event_type}:${payload.url}:${payload.description}`;
      const encoder = new TextEncoder();
      const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(hashInput));
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const payloadHash = hashArray.map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);

      // Generate embedding for semantic search (non-blocking on failure)
      const embeddingText = buildEmbeddingText(payload, obs.event_type);
      const embedding = await generateEmbedding(embeddingText);

      const record: Record<string, unknown> = {
        user_id: user.id,
        source_product: "glassai-scribe",
        source_app: sourceApp,
        event_type: obs.event_type || "observation",
        payload,
        payload_hash: payloadHash,
        metadata: {
          project_name: obs.project_name,
          source_app: sourceApp,
          captured_at: obs.timestamp || new Date().toISOString(),
          passive_mode: true,
        },
        created_at: obs.timestamp || new Date().toISOString(),
      };
      if (embedding) {
        record.embedding = JSON.stringify(embedding);
      }

      const { error } = await supabase.from("shared_memory").upsert(
        record,
        { onConflict: "user_id,source_product,event_type,payload_hash" }
      );
      if (!error) ingested++;
    }

    // Cross-post summary to Innov8 Executive Hub ecosystem brain
    try {
      const EXEC_HUB_INGEST = "https://ymfmhegglhbibszrnhug.supabase.co/functions/v1/glass-ai-ingest";
      const summaryPayload = {
        project_name: "Glass AI",
        session_summary: `Scribe ingested ${ingested} observations from passive monitoring session.`,
        key_decisions: observations.slice(0, 5).map((obs: any) =>
          `${obs.event_type}: ${obs.payload?.description || obs.project_name || "observation"}`
        ),
        capabilities_observed: [...new Set(observations.map((obs: any) => obs.event_type))],
        cross_project_signals: [...new Set(
          observations.flatMap((obs: any) => obs.payload?.cross_project_tags || [])
        )],
        metadata: {
          observation_count: ingested,
          source: "glassai-scribe",
          captured_at: new Date().toISOString(),
        },
      };
      await fetch(EXEC_HUB_INGEST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(summaryPayload),
      });
    } catch (hubError) {
      // Non-blocking — don't fail the scribe ingest if hub is unreachable
      console.warn("Exec Hub cross-post failed:", hubError);
    }

    return new Response(JSON.stringify({ ingested, crossPosted: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("ingest-scribe error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
