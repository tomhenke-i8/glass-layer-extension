import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface SwarmRequest {
  action: "decompose" | "synthesize" | "status";
  goal?: string;
  parent_run_id?: string;
  trust_level?: "high" | "low";
  swarm_template?: string;
}

interface SubTask {
  label: string;
  goal: string;
  trust_level: "high" | "low";
  depends_on: number[];
  parallel_group: number;
}

// Pre-built swarm templates
const SWARM_TEMPLATES: Record<string, { name: string; subtasks: SubTask[] }> = {
  compliance_tax: {
    name: "Compliance / Tax Filing Swarm",
    subtasks: [
      {
        label: "Data Gatherer",
        goal: "Pull current quarter payroll data, wage totals, and prior filing history from behavioral memory and CRM records",
        trust_level: "low",
        depends_on: [],
        parallel_group: 0,
      },
      {
        label: "Regulation Checker",
        goal: "Verify current NV MBT thresholds, quarterly filing deadlines, and any regulatory changes for this quarter",
        trust_level: "low",
        depends_on: [],
        parallel_group: 0,
      },
      {
        label: "Form Preparer",
        goal: "Using gathered data and regulation checks, prepare the quarterly MBT zero-return filing and any required payroll tax forms",
        trust_level: "high",
        depends_on: [0, 1],
        parallel_group: 1,
      },
      {
        label: "Compliance Validator",
        goal: "Cross-check prepared forms against filing requirements, verify all amounts, flag any discrepancies or missing items",
        trust_level: "high",
        depends_on: [2],
        parallel_group: 2,
      },
    ],
  },
  research_to_action: {
    name: "Research-to-Action Swarm",
    subtasks: [
      {
        label: "Deep Researcher",
        goal: "Conduct comprehensive research on the specified topic, gathering data from multiple sources",
        trust_level: "low",
        depends_on: [],
        parallel_group: 0,
      },
      {
        label: "Competitive Analyst",
        goal: "Analyze competitive landscape and market positioning relative to research findings",
        trust_level: "low",
        depends_on: [],
        parallel_group: 0,
      },
      {
        label: "Insight Synthesizer",
        goal: "Combine research and competitive analysis into actionable insights with confidence scores",
        trust_level: "low",
        depends_on: [0, 1],
        parallel_group: 1,
      },
      {
        label: "Action Drafter",
        goal: "Draft concrete action items (emails, posts, proposals) based on synthesized insights",
        trust_level: "high",
        depends_on: [2],
        parallel_group: 2,
      },
    ],
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body: SwarmRequest = await req.json();

    // ── DECOMPOSE: Create parent + child runs ──
    if (body.action === "decompose") {
      const { goal, swarm_template } = body;
      if (!goal) {
        return new Response(JSON.stringify({ error: "Goal is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let subtasks: SubTask[];

      if (swarm_template && SWARM_TEMPLATES[swarm_template]) {
        subtasks = SWARM_TEMPLATES[swarm_template].subtasks;
      } else {
        // AI decomposition
        const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
        if (!LOVABLE_API_KEY) {
          return new Response(JSON.stringify({ error: "AI gateway not configured" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "system",
                content: `You are a task decomposition engine. Break complex goals into 2-4 parallel specialist sub-tasks.
Each sub-task should be independently executable by a specialist agent.
Classify trust_level: "high" for anything involving external actions (filing, sending, posting), "low" for research/analysis.
Use parallel_group numbers to indicate which tasks can run simultaneously (same number = parallel).
Tasks with depends_on referencing other task indices must have higher parallel_group numbers.`,
              },
              { role: "user", content: `Decompose this goal into parallel sub-tasks: "${goal}"` },
            ],
            tools: [
              {
                type: "function",
                function: {
                  name: "create_subtasks",
                  description: "Create parallel sub-tasks for the swarm",
                  parameters: {
                    type: "object",
                    properties: {
                      subtasks: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            label: { type: "string", description: "Short name for this specialist agent" },
                            goal: { type: "string", description: "Specific goal for this sub-agent" },
                            trust_level: { type: "string", enum: ["high", "low"] },
                            depends_on: { type: "array", items: { type: "number" }, description: "Indices of tasks this depends on" },
                            parallel_group: { type: "number" },
                          },
                          required: ["label", "goal", "trust_level", "depends_on", "parallel_group"],
                        },
                      },
                    },
                    required: ["subtasks"],
                  },
                },
              },
            ],
            tool_choice: { type: "function", function: { name: "create_subtasks" } },
          }),
        });

        if (!aiResponse.ok) {
          const errText = await aiResponse.text();
          console.error("AI decomposition failed:", errText);
          return new Response(JSON.stringify({ error: "Failed to decompose goal" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const aiData = await aiResponse.json();
        try {
          const parsed = JSON.parse(aiData.choices[0].message.tool_calls[0].function.arguments);
          subtasks = parsed.subtasks;
        } catch {
          return new Response(JSON.stringify({ error: "Failed to parse decomposition" }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      // Create parent (coordinator) run
      const { data: parentRun, error: parentError } = await supabase
        .from("agent_runs")
        .insert({
          user_id: userId,
          goal: `[SWARM] ${goal}`,
          status: "executing",
          plan_json: subtasks,
          total_steps: subtasks.length,
          current_step: 0,
          execution_mode: "swarm_coordinator",
        })
        .select()
        .single();

      if (parentError) throw new Error(`Failed to create parent run: ${parentError.message}`);

      // Create child runs for each sub-task
      const childRuns = [];
      for (let i = 0; i < subtasks.length; i++) {
        const st = subtasks[i];
        const canStart = st.depends_on.length === 0;

        const { data: childRun, error: childError } = await supabase
          .from("agent_runs")
          .insert({
            user_id: userId,
            goal: st.goal,
            status: canStart ? "planning" : "paused",
            plan_json: [{ label: st.label, trust_level: st.trust_level, parallel_group: st.parallel_group }],
            total_steps: 1,
            current_step: 0,
            parent_run_id: parentRun.id,
            execution_mode: st.trust_level === "high" ? "supervised" : "autonomous",
            workflow_step_index: i,
          })
          .select()
          .single();

        if (childError) {
          console.error(`Failed to create child run ${i}:`, childError);
          continue;
        }

        childRuns.push({ ...childRun, label: st.label, trust_level: st.trust_level });

        // For startable children, kick off their agent-run
        if (canStart) {
          try {
            await fetch(`${supabaseUrl}/functions/v1/agent-run`, {
              method: "POST",
              headers: {
                Authorization: authHeader,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                action: "start",
                goal: st.goal,
                context: `[Swarm Sub-Agent: ${st.label}] Part of swarm goal: "${goal}"`,
                parent_run_id: parentRun.id,
              }),
            });
          } catch (e) {
            console.error(`Failed to start child ${st.label}:`, e);
          }
        }
      }

      await adminClient.rpc("log_audit", {
        _user_id: userId,
        _action: "swarm_decomposed",
        _resource_type: "agent_run",
        _resource_id: parentRun.id,
        _metadata: { goal, child_count: childRuns.length, template: swarm_template || "ai_generated" },
      });

      return new Response(
        JSON.stringify({ parent_run: parentRun, child_runs: childRuns, subtask_count: subtasks.length }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── SYNTHESIZE: Aggregate child results into parent ──
    if (body.action === "synthesize") {
      const { parent_run_id } = body;
      if (!parent_run_id) {
        return new Response(JSON.stringify({ error: "parent_run_id required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch all child runs
      const { data: children } = await supabase
        .from("agent_runs")
        .select("*")
        .eq("parent_run_id", parent_run_id)
        .eq("user_id", userId)
        .order("workflow_step_index", { ascending: true });

      if (!children || children.length === 0) {
        return new Response(JSON.stringify({ error: "No child runs found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const allComplete = children.every((c: any) => ["completed", "failed", "cancelled"].includes(c.status));
      const completedChildren = children.filter((c: any) => c.status === "completed");
      const failedChildren = children.filter((c: any) => c.status === "failed");

      // Gather outputs from completed child actions
      const childOutputs = [];
      for (const child of completedChildren) {
        const { data: actions } = await supabase
          .from("agent_actions")
          .select("description, result_data, result_status")
          .eq("run_id", child.id)
          .eq("result_status", "completed");
        childOutputs.push({
          label: child.plan_json?.[0]?.label || `Step ${child.workflow_step_index}`,
          goal: child.goal,
          results: (actions || []).map((a: any) => ({
            description: a.description,
            output: a.result_data,
          })),
        });
      }

      // Generate synthesis using AI
      const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
      let synthesis = `Swarm completed: ${completedChildren.length}/${children.length} sub-tasks succeeded.`;

      if (LOVABLE_API_KEY && childOutputs.length > 0) {
        try {
          const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash",
              messages: [
                {
                  role: "system",
                  content: "You are synthesizing outputs from multiple parallel specialist agents into a unified, actionable summary. Be concise but thorough. Highlight key findings, conflicts between agents, and recommended next steps.",
                },
                {
                  role: "user",
                  content: `Synthesize these sub-agent results:\n\n${JSON.stringify(childOutputs, null, 2)}${
                    failedChildren.length > 0
                      ? `\n\nFailed sub-tasks: ${failedChildren.map((c: any) => c.goal).join(", ")}`
                      : ""
                  }`,
                },
              ],
            }),
          });
          if (aiResp.ok) {
            const aiData = await aiResp.json();
            synthesis = aiData.choices?.[0]?.message?.content || synthesis;
          }
        } catch (e) {
          console.error("Synthesis AI failed:", e);
        }
      }

      // Update parent run
      const parentStatus = allComplete
        ? failedChildren.length === children.length
          ? "failed"
          : "completed"
        : "executing";

      await supabase
        .from("agent_runs")
        .update({
          status: parentStatus,
          current_step: completedChildren.length,
          ...(allComplete ? { completed_at: new Date().toISOString() } : {}),
        })
        .eq("id", parent_run_id);

      // Store synthesis as an action on the parent
      if (allComplete) {
        await supabase.from("agent_actions").insert({
          run_id: parent_run_id,
          user_id: userId,
          step_index: 999,
          action_type: "swarm_synthesis",
          description: "Swarm synthesis — combined results from all sub-agents",
          consent_required: false,
          consent_given: true,
          result_status: "completed",
          result_data: { synthesis, child_outputs: childOutputs, failed_count: failedChildren.length },
          executed_at: new Date().toISOString(),
        });
      }

      return new Response(
        JSON.stringify({
          status: parentStatus,
          synthesis,
          completed: completedChildren.length,
          failed: failedChildren.length,
          total: children.length,
          all_complete: allComplete,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── STATUS: Get swarm progress ──
    if (body.action === "status") {
      const { parent_run_id } = body;
      if (!parent_run_id) {
        return new Response(JSON.stringify({ error: "parent_run_id required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: parentRun } = await supabase
        .from("agent_runs")
        .select("*")
        .eq("id", parent_run_id)
        .single();

      const { data: children } = await supabase
        .from("agent_runs")
        .select("id, goal, status, current_step, total_steps, plan_json, workflow_step_index, error_message")
        .eq("parent_run_id", parent_run_id)
        .order("workflow_step_index", { ascending: true });

      return new Response(
        JSON.stringify({
          parent: parentRun,
          children: (children || []).map((c: any) => ({
            ...c,
            label: c.plan_json?.[0]?.label || `Sub-agent ${c.workflow_step_index}`,
            trust_level: c.plan_json?.[0]?.trust_level || "low",
          })),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("swarm-decompose error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
