// Glass AI — Bridge Export Receiver
// Accepts structured data from satellite projects (MailVault, etc.)
// Validates via shared secret and writes to bridge_exports table

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-bridge-key",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate via shared bridge key
    const bridgeKey = req.headers.get("x-bridge-key");
    const expectedKey = Deno.env.get("BRIDGE_SHARED_SECRET");
    if (!expectedKey) {
      throw new Error("BRIDGE_SHARED_SECRET not configured");
    }
    if (!bridgeKey || bridgeKey !== expectedKey) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const {
      user_id,
      source_project,
      export_type,
      payload,
      source_id,
    } = body;

    // Validate required fields
    if (!user_id || !source_project || !export_type || !payload) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: user_id, source_project, export_type, payload" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validTypes = ["contact", "thread_summary", "reply_signal", "relationship_score"];
    if (!validTypes.includes(export_type)) {
      return new Response(
        JSON.stringify({ error: `Invalid export_type. Must be one of: ${validTypes.join(", ")}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Dedup: if source_id provided, check for existing export
    if (source_id) {
      const { data: existing } = await supabase
        .from("bridge_exports")
        .select("id")
        .eq("source_project", source_project)
        .eq("source_id", source_id)
        .eq("user_id", user_id)
        .maybeSingle();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from("bridge_exports")
          .update({ payload, export_type, updated_at: new Date().toISOString() })
          .eq("id", existing.id);

        if (error) throw error;

        return new Response(
          JSON.stringify({ status: "updated", id: existing.id }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Insert new export
    const { data, error } = await supabase
      .from("bridge_exports")
      .insert({
        user_id,
        source_project,
        export_type,
        payload,
        source_id: source_id || null,
        status: "pending",
      })
      .select("id")
      .single();

    if (error) throw error;

    return new Response(
      JSON.stringify({ status: "created", id: data.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("receive-bridge-export error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
