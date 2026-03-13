import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const INNOV8_SUPABASE_URL = "https://ymfmhegglhbibszrnhug.supabase.co";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate the caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getUser(token);
    if (claimsError || !claimsData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "report-status") {
      // Report Glass AI project status to the ecosystem brain
      const payload = {
        project_name: "Glass AI",
        current_focus: body.current_focus || "Unknown",
        capabilities: body.capabilities || [],
        adr_content: body.adr_content || undefined,
      };

      const res = await fetch(
        `${INNOV8_SUPABASE_URL}/functions/v1/report-project-status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const result = await res.text();

      return new Response(JSON.stringify({ ok: true, result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "check-briefs") {
      // Check for pending ecosystem change briefs
      const res = await fetch(
        `${INNOV8_SUPABASE_URL}/functions/v1/receive-change-briefs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "check", project_name: "Glass AI" }),
        }
      );
      const result = await res.json();

      return new Response(JSON.stringify({ ok: true, briefs: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "submit-brief") {
      // Submit a change brief to the ecosystem
      const res = await fetch(
        `${INNOV8_SUPABASE_URL}/functions/v1/receive-change-briefs`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "submit",
            source_project: "Glass AI",
            change_type: body.change_type || "new_capability",
            summary: body.summary || "",
            affected_projects: body.affected_projects || [],
            recommended_actions: body.recommended_actions || [],
            assessment_required: body.assessment_required ?? true,
            priority: body.priority || "medium",
          }),
        }
      );
      const result = await res.text();

      return new Response(JSON.stringify({ ok: true, result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ error: "Unknown action. Use: report-status, check-briefs, submit-brief" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
