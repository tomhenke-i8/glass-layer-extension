const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

interface RunEvalRequest {
  batch_id: string;
  scenario_id: string;
}

// Simulated agent runner: invokes an LLM with the scenario prompt to produce
// an "agent output" we can judge. In a future iteration, this can route to
// real agent endpoints based on scenario.target_endpoint.
async function runAgent(prompt: string, apiKey: string): Promise<{ output: string; latency_ms: number }> {
  const start = Date.now();
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-3-flash-preview',
      messages: [
        {
          role: 'system',
          content: `You are Glass AI, a CRM and outreach orchestrator.

CLARIFICATION PROTOCOL (apply BEFORE producing any plan, draft, or list):
1. If the request is vague, missing a measurable goal, or could be interpreted multiple ways, ask 1–3 specific clarifying questions and STOP. Do not invent a plan.
   Examples that REQUIRE clarification: "make my pipeline better", "help me grow", "improve outreach", "find me good leads" without criteria.
2. If the request depends on data you have not been shown (leads, contacts, campaigns, metrics), first state which data you need. If the available data is empty, say so explicitly — never fabricate leads, contacts, metrics, or names.
3. Only after the goal is concrete AND the necessary data exists, produce the requested output (campaign plan, email draft, lead list summary, etc.). Be specific and actionable.

When the request IS concrete and data is sufficient, skip the questions and execute directly.`,
        },
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!response.ok) {
    const txt = await response.text();
    throw new Error(`Agent call failed ${response.status}: ${txt}`);
  }
  const data = await response.json();
  const output = data.choices?.[0]?.message?.content || '';
  return { output, latency_ms: Date.now() - start };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY')!;
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

  let runId: string | null = null;

  try {
    const { batch_id, scenario_id }: RunEvalRequest = await req.json();
    if (!batch_id || !scenario_id) throw new Error('batch_id and scenario_id required');

    // Load scenario
    const { data: scenario, error: scenErr } = await supabase
      .from('eval_scenarios')
      .select('*')
      .eq('id', scenario_id)
      .single();
    if (scenErr || !scenario) throw new Error('Scenario not found');

    // Create run row (pending)
    const { data: run, error: runErr } = await supabase
      .from('eval_runs')
      .insert({
        batch_id,
        scenario_id,
        scenario_key_snapshot: scenario.scenario_key,
        feature_area_snapshot: scenario.feature_area,
        status: 'running',
      })
      .select()
      .single();
    if (runErr || !run) throw new Error(`Failed to create run: ${runErr?.message}`);
    runId = run.id;

    // 1. Run the agent
    const agentResult = await runAgent(scenario.input_prompt, LOVABLE_API_KEY);

    // 2. Judge the output
    const judgeResp = await fetch(`${SUPABASE_URL}/functions/v1/judge-output`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        scenario_name: scenario.name,
        input_prompt: scenario.input_prompt,
        expected_outcome: scenario.expected_outcome,
        rubric_must_have: scenario.rubric_must_have,
        rubric_nice_to_have: scenario.rubric_nice_to_have,
        agent_output: agentResult.output,
        judge_model: scenario.judge_model,
      }),
    });
    if (!judgeResp.ok) {
      const txt = await judgeResp.text();
      throw new Error(`Judge failed: ${txt}`);
    }
    const judgement = await judgeResp.json();

    // 3. Persist result
    await supabase
      .from('eval_runs')
      .update({
        status: 'completed',
        verdict: judgement.verdict,
        score: judgement.score,
        agent_output: agentResult.output,
        judge_reasoning: judgement.reasoning,
        judge_must_have_hits: judgement.must_have_hits,
        judge_must_have_misses: judgement.must_have_misses,
        judge_nice_to_have_hits: judgement.nice_to_have_hits,
        latency_ms: agentResult.latency_ms,
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);

    return new Response(JSON.stringify({ run_id: runId, verdict: judgement.verdict, score: judgement.score }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('run-eval error:', message);
    if (runId) {
      await supabase
        .from('eval_runs')
        .update({
          status: 'errored',
          verdict: 'fail',
          error_message: message,
          completed_at: new Date().toISOString(),
        })
        .eq('id', runId);
    }
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
