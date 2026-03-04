import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

      const { error } = await supabase.from("shared_memory").upsert(
        {
          user_id: user.id,
          source_product: "glassai-scribe",
          event_type: obs.event_type || "observation",
          payload,
          payload_hash: payloadHash,
          metadata: {
            project_name: obs.project_name,
            captured_at: obs.timestamp || new Date().toISOString(),
            passive_mode: true,
          },
          created_at: obs.timestamp || new Date().toISOString(),
        },
        { onConflict: "user_id,source_product,event_type,payload_hash" }
      );
      if (!error) ingested++;
    }

    return new Response(JSON.stringify({ ingested }), {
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
