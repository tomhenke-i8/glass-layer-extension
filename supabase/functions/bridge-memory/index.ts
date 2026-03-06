import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Cross-Product Data Bridge API
 * 
 * Enables data exchange between Glass AI, PortalHub, Virtual Team Builder,
 * 5500 Insights, and Innov8 Hub using a standardized memory event format.
 * 
 * Actions:
 * - publish: Write a memory event from any product
 * - subscribe: Read memory events, optionally filtered by source product
 * - products: List connected products for the user
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Auth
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

    if (action === "publish") {
      // Publish memory events from any product
      const { events } = body;
      if (!Array.isArray(events) || events.length === 0) {
        return new Response(JSON.stringify({ published: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let published = 0;
      for (const event of events.slice(0, 200)) {
        const { error } = await supabase.from("shared_memory").upsert(
          {
            user_id: user.id,
            source_product: event.source || "glassai",
            event_type: event.event_type || "observation",
            payload: event.payload || {},
            metadata: event.metadata || {},
            created_at: new Date().toISOString(),
          },
          { onConflict: "user_id,source_product,event_type,payload_hash" }
        );
        if (!error) published++;
      }

      return new Response(JSON.stringify({ published }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "subscribe") {
      // Read events, optionally filtered by source product
      const { source, event_type, since, limit: lim = 100 } = body;
      let query = supabase
        .from("shared_memory")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(Math.min(lim, 500));

      if (source) query = query.eq("source_product", source);
      if (event_type) query = query.eq("event_type", event_type);
      if (since) query = query.gt("created_at", since);

      const { data, error } = await query;
      if (error) throw error;

      return new Response(JSON.stringify({ events: data || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "products") {
      // List distinct source products for this user
      const { data, error } = await supabase
        .from("shared_memory")
        .select("source_product")
        .eq("user_id", user.id);

      if (error) throw error;

      const products = [...new Set((data || []).map((r: any) => r.source_product))];
      return new Response(JSON.stringify({ products }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_task_profiles") {
      // Fetch active task profiles for the user
      const { data, error } = await supabase
        .from("browser_task_profiles")
        .select("id, name, trigger_type, domain_patterns, content_patterns, is_active, priority, profile_config, topic_cluster, min_dwell_seconds")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("priority", { ascending: true });

      if (error) throw error;
      return new Response(JSON.stringify({ profiles: data || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "increment_trigger") {
      const { profile_id } = body;
      if (profile_id) {
        await supabase
          .from("browser_task_profiles")
          .update({
            trigger_count: supabase.rpc ? undefined : 0, // fallback
            last_triggered_at: new Date().toISOString(),
          })
          .eq("id", profile_id)
          .eq("user_id", user.id);

        // Use raw SQL via rpc for atomic increment
        await supabase.rpc("increment_trigger_count" as any, { p_id: profile_id });
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "bridge_from_behavioral") {
      // Bridge existing behavioral_memory data into shared_memory format
      const { data: memories, error: memError } = await supabase
        .from("behavioral_memory")
        .select("*")
        .eq("user_id", user.id)
        .gt("expires_at", new Date().toISOString())
        .order("captured_at", { ascending: false })
        .limit(500);

      if (memError) throw memError;

      let bridged = 0;
      for (const mem of memories || []) {
        const { error } = await supabase.from("shared_memory").upsert(
          {
            user_id: user.id,
            source_product: "glassai",
            event_type: "observation",
            payload: {
              type: mem.type,
              value: mem.value,
              label: mem.label,
              domain: mem.domain,
              source_url: mem.source_url,
              source_title: mem.source_title,
              field_name: mem.field_name,
              field_type: mem.field_type,
              captured_at: mem.captured_at,
            },
            metadata: { bridged: true, original_id: mem.id },
            created_at: mem.captured_at,
          },
          { onConflict: "user_id,source_product,event_type,payload_hash" }
        );
        if (!error) bridged++;
      }

      return new Response(JSON.stringify({ bridged }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "save_followup") {
      // Save selected text as a follow-up item in behavioral_memory
      const { entry } = body;
      if (!entry || !entry.value) {
        return new Response(JSON.stringify({ error: "Missing entry value" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90); // 90-day retention for follow-ups

      const { data, error: insertError } = await supabase
        .from("behavioral_memory")
        .insert({
          user_id: user.id,
          type: "follow_up",
          value: entry.value,
          label: entry.label || "Follow-up",
          source_url: entry.source_url || "",
          source_title: entry.source_title || "",
          domain: entry.domain || "",
          field_name: entry.field_name || "user_saved",
          field_type: entry.field_type || "selection",
          embedding_text: entry.embedding_text || `Follow-up: ${entry.value}`,
          captured_at: entry.captured_at || new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Also bridge to shared_memory for cross-product visibility
      await supabase.from("shared_memory").insert({
        user_id: user.id,
        source_product: "glassai",
        event_type: "follow_up",
        payload: {
          value: entry.value,
          source_url: entry.source_url,
          source_title: entry.source_title,
          domain: entry.domain,
        },
        metadata: { saved_via: "context_menu", behavioral_memory_id: data?.id },
      });

      return new Response(JSON.stringify({ saved: true, id: data?.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_followups") {
      // Retrieve follow-up items for the dashboard
      const { status: filterStatus, limit: lim = 50 } = body;
      let query = supabase
        .from("behavioral_memory")
        .select("*")
        .eq("user_id", user.id)
        .eq("type", "follow_up")
        .gt("expires_at", new Date().toISOString())
        .order("captured_at", { ascending: false })
        .limit(Math.min(lim, 200));

      const { data, error: queryError } = await query;
      if (queryError) throw queryError;

      return new Response(JSON.stringify({ followups: data || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "resolve_followup") {
      // Mark a follow-up as resolved by updating its label
      const { id } = body;
      if (!id) {
        return new Response(JSON.stringify({ error: "Missing id" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: updateError } = await supabase
        .from("behavioral_memory")
        .update({ label: "Follow-up (Resolved)", field_name: "resolved" })
        .eq("id", id)
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      return new Response(JSON.stringify({ resolved: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("bridge-memory error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
