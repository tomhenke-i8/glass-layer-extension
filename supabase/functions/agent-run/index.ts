import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface AgentStep {
  index: number;
  action_type: string;
  description: string;
  target_url?: string;
  consent_required: boolean;
  params: Record<string, unknown>;
}

interface AgentRunRequest {
  action: "start" | "consent" | "pause" | "resume" | "cancel";
  goal?: string;
  run_id?: string;
  action_id?: string;
  template_json?: Record<string, unknown>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body: AgentRunRequest = await req.json();

    switch (body.action) {
      case "start":
        return await handleStart(supabase, userId, body);
      case "consent":
        return await handleConsent(supabase, userId, body);
      case "pause":
        return await handleStatusChange(supabase, userId, body.run_id!, "paused");
      case "resume":
        return await handleStatusChange(supabase, userId, body.run_id!, "executing");
      case "cancel":
        return await handleStatusChange(supabase, userId, body.run_id!, "cancelled");
      default:
        return new Response(JSON.stringify({ error: "Invalid action" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (e) {
    console.error("agent-run error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleStart(supabase: any, userId: string, body: AgentRunRequest) {
  // Check concurrency limit: max 1 active run per user
  const { data: activeRuns } = await supabase
    .from("agent_runs")
    .select("id")
    .eq("user_id", userId)
    .in("status", ["planning", "executing", "awaiting_consent"])
    .limit(1);

  if (activeRuns && activeRuns.length > 0) {
    return new Response(JSON.stringify({
      error: "Agent busy",
      message: "You already have an active agent run. Please wait for it to complete or cancel it.",
      active_run_id: activeRuns[0].id,
    }), {
      status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const goal = body.goal;
  if (!goal) {
    return new Response(JSON.stringify({ error: "Goal is required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Step 1: Plan — decompose goal into steps using AI
  const steps = await decomposeGoal(goal, body.template_json);

  // Step 2: Create the run
  const { data: run, error: runError } = await supabase
    .from("agent_runs")
    .insert({
      user_id: userId,
      goal,
      status: "awaiting_consent",
      plan_json: steps,
      total_steps: steps.length,
      current_step: 0,
    })
    .select()
    .single();

  if (runError) throw new Error(`Failed to create run: ${runError.message}`);

  // Step 3: Create action records for each step
  const actions = steps.map((step: AgentStep, i: number) => ({
    run_id: run.id,
    user_id: userId,
    step_index: i,
    action_type: step.action_type,
    description: step.description,
    target_url: step.target_url || null,
    consent_required: step.consent_required,
    result_status: "pending",
  }));

  const { error: actionsError } = await supabase
    .from("agent_actions")
    .insert(actions);

  if (actionsError) throw new Error(`Failed to create actions: ${actionsError.message}`);

  // Log to audit
  await supabase.rpc("log_audit", {
    _user_id: userId,
    _action: "agent_run_started",
    _resource_type: "agent_run",
    _resource_id: run.id,
    _metadata: { goal, step_count: steps.length },
  });

  return new Response(JSON.stringify({ run, steps }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleConsent(supabase: any, userId: string, body: AgentRunRequest) {
  const { action_id, run_id } = body;
  if (!action_id || !run_id) {
    return new Response(JSON.stringify({ error: "action_id and run_id required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Mark consent given
  const { error: consentError } = await supabase
    .from("agent_actions")
    .update({
      consent_given: true,
      consent_at: new Date().toISOString(),
    })
    .eq("id", action_id)
    .eq("user_id", userId);

  if (consentError) throw new Error(`Consent update failed: ${consentError.message}`);

  // Log consent to audit
  await supabase.rpc("log_audit", {
    _user_id: userId,
    _action: "agent_action_consented",
    _resource_type: "agent_action",
    _resource_id: action_id,
    _metadata: { run_id },
  });

  // Execute the action
  const { data: action } = await supabase
    .from("agent_actions")
    .select("*")
    .eq("id", action_id)
    .single();

  if (!action) {
    return new Response(JSON.stringify({ error: "Action not found" }), {
      status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Execute step
  const result = await executeAction(action);

  // Update action with result
  await supabase
    .from("agent_actions")
    .update({
      result_status: result.success ? "completed" : "failed",
      result_data: result.data || {},
      error_message: result.error || null,
      executed_at: new Date().toISOString(),
    })
    .eq("id", action_id);

  // Advance run
  const { data: run } = await supabase
    .from("agent_runs")
    .select("*")
    .eq("id", run_id)
    .single();

  if (run) {
    const nextStep = run.current_step + 1;
    const isComplete = nextStep >= run.total_steps;
    await supabase
      .from("agent_runs")
      .update({
        current_step: nextStep,
        status: isComplete ? "completed" : "awaiting_consent",
        completed_at: isComplete ? new Date().toISOString() : null,
      })
      .eq("id", run_id);
  }

  return new Response(JSON.stringify({ result, next_step: (run?.current_step || 0) + 1 }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleStatusChange(supabase: any, userId: string, runId: string, status: string) {
  const update: Record<string, unknown> = { status };
  if (status === "cancelled") update.completed_at = new Date().toISOString();

  const { error } = await supabase
    .from("agent_runs")
    .update(update)
    .eq("id", runId)
    .eq("user_id", userId);

  if (error) throw new Error(`Status update failed: ${error.message}`);

  await supabase.rpc("log_audit", {
    _user_id: userId,
    _action: `agent_run_${status}`,
    _resource_type: "agent_run",
    _resource_id: runId,
  });

  return new Response(JSON.stringify({ success: true, status }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// AI-powered goal decomposition
async function decomposeGoal(goal: string, template?: Record<string, unknown>): Promise<AgentStep[]> {
  // If a template is provided, use its pre-defined steps
  if (template?.steps && Array.isArray(template.steps)) {
    return (template.steps as AgentStep[]).map((s, i) => ({
      ...s,
      index: i,
      consent_required: s.consent_required !== false,
    }));
  }

  // Use Lovable AI to decompose the goal
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    // Fallback: return a simple plan
    return [{
      index: 0,
      action_type: "web_navigate",
      description: `Execute: ${goal}`,
      consent_required: true,
      params: { goal },
    }];
  }

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are an autonomous agent planner. Decompose user goals into concrete, executable steps.
Each step must have: action_type (one of: web_navigate, web_click, web_type, web_screenshot, send_email, send_sms, post_social, api_call, file_operation, wait), description (plain English), target_url (if web), consent_required (true for any external/destructive action), and params (action-specific).
Return ONLY a JSON array of steps. Keep steps atomic and safe.`,
          },
          { role: "user", content: `Decompose this goal into executable steps: "${goal}"` },
        ],
        tools: [{
          type: "function",
          function: {
            name: "plan_steps",
            description: "Return the decomposed agent steps",
            parameters: {
              type: "object",
              properties: {
                steps: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      action_type: { type: "string", enum: ["web_navigate", "web_click", "web_type", "web_screenshot", "send_email", "send_sms", "post_social", "api_call", "file_operation", "wait"] },
                      description: { type: "string" },
                      target_url: { type: "string" },
                      consent_required: { type: "boolean" },
                      params: { type: "object" },
                    },
                    required: ["action_type", "description", "consent_required"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["steps"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "plan_steps" } },
      }),
    });

    if (!response.ok) {
      console.error("AI planning failed:", response.status);
      return [{ index: 0, action_type: "web_navigate", description: goal, consent_required: true, params: {} }];
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      return (parsed.steps || []).map((s: any, i: number) => ({ ...s, index: i, params: s.params || {} }));
    }
  } catch (e) {
    console.error("Goal decomposition error:", e);
  }

  return [{ index: 0, action_type: "web_navigate", description: goal, consent_required: true, params: {} }];
}

// Execute a single action (stub — will be expanded with real skill implementations)
async function executeAction(action: any): Promise<{ success: boolean; data?: any; error?: string }> {
  console.log(`Executing action: ${action.action_type} — ${action.description}`);

  // For v1, actions that require real external execution are delegated
  // to the extension (local) or Safe Web Mode (cloud). This function
  // records the intent and returns success for now.
  switch (action.action_type) {
    case "web_navigate":
    case "web_click":
    case "web_type":
    case "web_screenshot":
      // These are dispatched to the extension/desktop via realtime
      return { success: true, data: { dispatched: true, execution_target: "extension" } };

    case "send_email":
    case "send_sms":
    case "post_social":
    case "api_call":
      // Cloud-executed actions — will integrate VTB skills
      return { success: true, data: { dispatched: true, execution_target: "cloud" } };

    case "file_operation":
    case "wait":
      return { success: true, data: { completed: true } };

    default:
      return { success: false, error: `Unknown action type: ${action.action_type}` };
  }
}
