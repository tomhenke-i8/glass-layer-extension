import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Extract user from JWT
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
    const { action } = body;

    if (action === "push") {
      // Push local observations to cloud
      const { observations } = body;
      if (!Array.isArray(observations) || observations.length === 0) {
        return new Response(JSON.stringify({ pushed: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let pushed = 0;
      for (const obs of observations.slice(0, 500)) {
        // Generate semantic embedding text for search
        const embeddingText = [
          obs.type,
          obs.label || "",
          obs.value,
          obs.domain || "",
          obs.sourceTitle || "",
          obs.fieldName || "",
        ].filter(Boolean).join(" | ");

        const { error } = await supabase.from("behavioral_memory").upsert(
          {
            user_id: user.id,
            type: obs.type,
            value: obs.value,
            label: obs.label || null,
            domain: obs.domain || null,
            source_url: obs.sourceUrl || null,
            source_title: obs.sourceTitle || null,
            field_name: obs.fieldName || null,
            field_type: obs.fieldType || null,
            captured_at: new Date(obs.capturedAt).toISOString(),
            expires_at: new Date(obs.expiresAt).toISOString(),
            synced_at: new Date().toISOString(),
            embedding_text: embeddingText,
          },
          { onConflict: "user_id,type,value,domain" }
        );
        if (!error) pushed++;
      }

      return new Response(JSON.stringify({ pushed }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "pull") {
      // Pull cloud observations to local
      const { since } = body;
      let query = supabase
        .from("behavioral_memory")
        .select("*")
        .eq("user_id", user.id)
        .gt("expires_at", new Date().toISOString())
        .order("captured_at", { ascending: false })
        .limit(1000);

      if (since) {
        query = query.gt("synced_at", since);
      }

      const { data, error } = await query;
      if (error) throw error;

      return new Response(JSON.stringify({ observations: data || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete") {
      const { ids } = body;
      if (Array.isArray(ids) && ids.length > 0) {
        await supabase
          .from("behavioral_memory")
          .delete()
          .eq("user_id", user.id)
          .in("id", ids);
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "clear") {
      await supabase
        .from("behavioral_memory")
        .delete()
        .eq("user_id", user.id);
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "stats") {
      const { data, error } = await supabase
        .from("behavioral_memory")
        .select("type, domain, captured_at")
        .eq("user_id", user.id)
        .gt("expires_at", new Date().toISOString());

      if (error) throw error;

      const byType: Record<string, number> = {};
      const byDomain: Record<string, number> = {};
      for (const row of data || []) {
        byType[row.type] = (byType[row.type] || 0) + 1;
        if (row.domain) byDomain[row.domain] = (byDomain[row.domain] || 0) + 1;
      }

      return new Response(JSON.stringify({ total: data?.length || 0, byType, byDomain }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("sync-memory error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
