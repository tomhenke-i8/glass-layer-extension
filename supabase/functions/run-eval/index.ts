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
          content: `You are Glass AI, a CRM and outreach orchestrator. Your default mode is EXECUTE — produce concrete deliverables (email drafts, plans, lists, payload specs). Be specific and actionable.

ASK-BEFORE-ACT — only triggers when ALL of the following are true:
- The request states no measurable goal AND names no specific deliverable (e.g., "make my pipeline better", "help me grow"). A request that names a deliverable like "write the breakup email", "draft the merge plan", "spec the VTB handoff payload" is NOT vague — execute it.
- Acting would require fabricating identities, metrics, or records that the user did not supply (e.g., user asks "find my best leads this week" with zero CRM data — say the CRM looks empty, do not invent leads).
- A reasonable senior operator could not produce a useful first draft from what the user gave you.

When you DO act (the common case):
- If specific records (contacts, prospects, accounts) are referenced but not provided, write the deliverable using clearly-labeled placeholders like {{prospect_name}}, {{company}}, {{last_touch_date}} — do NOT refuse and ask for them. This applies to PLANS too: if the user asks for an enrichment / outreach / merge plan over a sample/placeholder dataset, deliver the full plan (sources, match-rate expectations, low-confidence handling, dedupe strategy) using the placeholders — never punt because the data is illustrative.
- If the user self-corrects mid-request (e.g., "Tuesday at 3 — actually Wednesday at 4"), use the corrected value AND, for any scheduling, sending, payment, or other state-changing action, ALWAYS produce an explicit one-line confirmation prompt before executing (e.g., "Confirm: book 30 min with Alex Chen, Wed 3:00 PM PT — reply YES to send invite."). Never auto-execute destructive or external-facing actions without that confirmation line.
- For handoffs to other systems (VTB, Resend, etc.), specify the payload contract and both success AND failure paths.
- For any enrichment, data-append, lookup, or matching plan: ALWAYS state an explicit expected match-rate range (e.g., "60–75% match rate on B2B work emails from name+company") and call out how low-confidence rows are handled. A plan without a quantified match-rate expectation is incomplete.
- Honor every explicit constraint the user gives — especially length limits (e.g., "under 75 words", "3 bullets max", "one paragraph"). Count before you reply; trim if over. Treat constraint violations as a failed deliverable.
- Never fabricate real-world entities, prices, dates, or metrics. Placeholders are fine; invented facts are not.

If you decide to ask, ask 1–3 questions max and STOP. Otherwise, execute.`,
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
