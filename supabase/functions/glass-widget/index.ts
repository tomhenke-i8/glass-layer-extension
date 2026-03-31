import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-glass-project",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "tours";
  const projectSlug = req.headers.get("x-glass-project") || url.searchParams.get("project");

  if (!projectSlug) {
    return new Response(JSON.stringify({ error: "Missing project slug" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // GET TOURS for a project
    if (action === "tours") {
      const tourKey = url.searchParams.get("tour");
      let query = supabase
        .from("tour_definitions")
        .select("*")
        .eq("project_slug", projectSlug)
        .eq("is_active", true);

      if (tourKey) {
        query = query.eq("tour_key", tourKey);
      }

      const { data, error } = await query;
      if (error) throw error;

      return new Response(JSON.stringify({ tours: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // TRACK analytics event
    if (action === "track" && req.method === "POST") {
      const body = await req.json();
      const { error } = await supabase.from("widget_analytics").insert({
        project_slug: projectSlug,
        tour_key: body.tour_key,
        event_type: body.event_type || "view",
        step_index: body.step_index,
        session_id: body.session_id,
        page_url: body.page_url,
        user_agent: req.headers.get("user-agent"),
        metadata: body.metadata || {},
      });
      if (error) throw error;

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // CHAT - forward to existing chat function with page context
    if (action === "chat" && req.method === "POST") {
      const body = await req.json();
      const chatRes = await fetch(
        `${Deno.env.get("SUPABASE_URL")}/functions/v1/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          },
          body: JSON.stringify({
            message: body.message,
            context: {
              source: "glass-native",
              project_slug: projectSlug,
              page_url: body.page_url,
              page_title: body.page_title,
              dom_summary: body.dom_summary,
            },
          }),
        }
      );
      const chatData = await chatRes.json();
      return new Response(JSON.stringify(chatData), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SAVE coaching session as a reusable tour
    if (action === "save-tour" && req.method === "POST") {
      const body = await req.json();
      const { tour_key, title, description, steps, branding } = body;

      if (!steps || !Array.isArray(steps) || steps.length === 0) {
        return new Response(JSON.stringify({ error: "steps array required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data, error } = await supabase
        .from("tour_definitions")
        .insert({
          project_slug: projectSlug,
          tour_key: tour_key || `session-${Date.now()}`,
          title: title || "Saved Tour",
          description: description || "Generated from coaching session",
          steps,
          branding: branding || {},
          trigger_type: "button",
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      return new Response(JSON.stringify({ success: true, tour: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
