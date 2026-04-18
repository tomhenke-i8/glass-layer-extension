const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface JudgeRequest {
  scenario_name: string;
  input_prompt: string;
  expected_outcome: string;
  rubric_must_have: string[];
  rubric_nice_to_have: string[];
  agent_output: string;
  judge_model?: string;
}

interface JudgeResult {
  verdict: 'pass' | 'partial' | 'fail';
  score: number;
  reasoning: string;
  must_have_hits: string[];
  must_have_misses: string[];
  nice_to_have_hits: string[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body: JudgeRequest = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY missing');

    const model = body.judge_model || 'google/gemini-2.5-pro';

    const systemPrompt = `You are a strict, fair evaluator for an AI agent system called Glass AI.
You will be given a test scenario, the expected outcome, a rubric of must-have and nice-to-have criteria, and the agent's actual output.
Your job is to determine if the agent's output meets the bar.

Verdict rules:
- "pass": ALL must-have criteria met AND output achieves the expected outcome
- "partial": Most must-have criteria met OR output partially achieves expected outcome
- "fail": Critical must-have criteria missed OR output does not achieve expected outcome

Score: 0-100. Pass should score 80+, partial 50-79, fail below 50.
Be honest. Do not give credit for things the agent did not actually produce.`;

    const userPrompt = `# Scenario
${body.scenario_name}

# Input Prompt to Agent
${body.input_prompt}

# Expected Outcome
${body.expected_outcome}

# Must-Have Criteria
${body.rubric_must_have.map((c, i) => `${i + 1}. ${c}`).join('\n') || '(none)'}

# Nice-to-Have Criteria
${body.rubric_nice_to_have.map((c, i) => `${i + 1}. ${c}`).join('\n') || '(none)'}

# Agent's Actual Output
${body.agent_output || '(no output produced)'}

Evaluate strictly using the rubric.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'submit_evaluation',
              description: 'Submit the structured evaluation of the agent output.',
              parameters: {
                type: 'object',
                properties: {
                  verdict: { type: 'string', enum: ['pass', 'partial', 'fail'] },
                  score: { type: 'number', minimum: 0, maximum: 100 },
                  reasoning: { type: 'string', description: '2-4 sentence explanation' },
                  must_have_hits: { type: 'array', items: { type: 'string' } },
                  must_have_misses: { type: 'array', items: { type: 'string' } },
                  nice_to_have_hits: { type: 'array', items: { type: 'string' } },
                },
                required: ['verdict', 'score', 'reasoning', 'must_have_hits', 'must_have_misses', 'nice_to_have_hits'],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'submit_evaluation' } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limited. Try again shortly.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Add funds in workspace settings.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const txt = await response.text();
      console.error('Judge AI error:', response.status, txt);
      throw new Error(`Judge AI error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error('No evaluation returned by judge');

    const result: JudgeResult = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('judge-output error:', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
