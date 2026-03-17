import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const PROJECT_NAME = "Glass AI";
const DEFAULT_ECOSYSTEM_URL = "https://ymfmhegglhbibszrnhug.supabase.co";
const AUTH_REQUIRED_ACTIONS = new Set(["report-status", "submit-brief"]);

type JsonRecord = Record<string, unknown>;

async function callEcosystem(functionName: string, payload: JsonRecord) {
  const ecosystemUrl = DEFAULT_ECOSYSTEM_URL;
  const ecosystemApiKey = Deno.env.get("VTB_API_KEY");

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  if (ecosystemApiKey) {
    headers["apikey"] = ecosystemApiKey;
    headers["Authorization"] = `Bearer ${ecosystemApiKey}`;
  }

  const response = await fetch(`${ecosystemUrl}/functions/v1/${functionName}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(9000),
  });

  const responseText = await response.text();
  let parsed: unknown = responseText;
  try {
    parsed = responseText ? JSON.parse(responseText) : null;
  } catch {
    // keep raw response text
  }

  if (!response.ok) {
    throw new Error(
      `Ecosystem call failed (${functionName}) [${response.status}]: ${typeof parsed === "string" ? parsed : JSON.stringify(parsed)}`,
    );
  }

  return parsed;
}

async function getCallerUserId(authHeader: string | null): Promise<string | null> {
  if (!authHeader?.startsWith("Bearer ")) return null;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const token = authHeader.replace("Bearer ", "");
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let body: JsonRecord = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const action = String(body.action || "");
    if (!action) {
      return new Response(JSON.stringify({ error: "Missing action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerUserId = await getCallerUserId(req.headers.get("Authorization"));
    if (AUTH_REQUIRED_ACTIONS.has(action) && !callerUserId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "report-status") {
      const payload = {
        project_name: PROJECT_NAME,
        current_focus: body.current_focus || "Unknown",
        capabilities: Array.isArray(body.capabilities) ? body.capabilities : [],
        adr_content: body.adr_content || undefined,
      };

      const result = await callEcosystem("report-project-status", payload);
      return new Response(JSON.stringify({ ok: true, result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "check-briefs") {
      const result = await callEcosystem("receive-change-briefs", {
        action: "check",
        project_name: PROJECT_NAME,
      });

      return new Response(JSON.stringify({ ok: true, briefs: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "submit-brief") {
      const result = await callEcosystem("receive-change-briefs", {
        action: "submit",
        source_project: PROJECT_NAME,
        change_type: body.change_type || "new_capability",
        summary: body.summary || "",
        affected_projects: Array.isArray(body.affected_projects) ? body.affected_projects : [],
        recommended_actions: Array.isArray(body.recommended_actions) ? body.recommended_actions : [],
        assessment_required: body.assessment_required ?? true,
        priority: body.priority || "medium",
      });

      return new Response(JSON.stringify({ ok: true, result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "project-watcher") {
      const result = await callEcosystem("project-watcher", {
        prompt: body.prompt || "",
        project_name: PROJECT_NAME,
      });

      return new Response(JSON.stringify({ ok: true, watcher: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get-project-context" || action === "get-oauth-setup") {
      const result = await callEcosystem("get-project-context", {
        project_name: PROJECT_NAME,
      });

      return new Response(JSON.stringify({ ok: true, context: result }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        error:
          "Unknown action. Use: report-status, check-briefs, submit-brief, project-watcher, get-project-context",
      }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
