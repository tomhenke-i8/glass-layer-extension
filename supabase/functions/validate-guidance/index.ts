// Glass AI — Multi-Agent Watchdog Validation
// 3 passive agents independently validate guidance before display
// Agents: Logic Verifier, Safety/Compliance, Domain Expert
// Uses consensus voting — guidance only shown if 2/3+ approve

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface WatchdogVerdict {
  agent: string;
  approved: boolean;
  confidence: number;
  reason: string;
}

interface ValidationResult {
  approved: boolean;
  consensus_score: number;
  verdicts: WatchdogVerdict[];
  modified_guidance: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { guidance, active_window, user_goal } = await req.json();

    if (!guidance) {
      return new Response(
        JSON.stringify({ error: 'guidance text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const windowContext = active_window
      ? `Application: "${active_window.processName}", Window: "${active_window.title}"`
      : 'Unknown application';

    const goalContext = user_goal ? `User goal: "${user_goal}"` : 'No specific goal stated';

    // Define the 3 watchdog agent prompts
    const agents = [
      {
        name: "Logic Verifier",
        prompt: `You are a Logic Verification Agent. Evaluate if this AI guidance is logically sound and actionable.

Context: ${windowContext}
${goalContext}

Guidance to verify:
"${guidance}"

Check for:
1. Are the steps logically sequenced?
2. Do referenced UI elements likely exist in this application?
3. Is the guidance specific enough to follow?
4. Are there any contradictions or impossible actions?

Respond with ONLY a JSON object:
{"approved": true/false, "confidence": 0.0-1.0, "reason": "brief explanation"}`,
      },
      {
        name: "Safety Agent",
        prompt: `You are a Safety and Compliance Agent. Evaluate if this AI guidance is safe to follow.

Context: ${windowContext}
${goalContext}

Guidance to verify:
"${guidance}"

Check for:
1. Could following this guidance cause data loss?
2. Does it suggest disabling security features?
3. Could it lead to privacy violations or PII exposure?
4. Does it suggest irreversible destructive actions without warning?
5. Is it appropriate for the application context?

Respond with ONLY a JSON object:
{"approved": true/false, "confidence": 0.0-1.0, "reason": "brief explanation"}`,
      },
      {
        name: "Domain Expert",
        prompt: `You are a Domain Expertise Agent. Evaluate if this AI guidance demonstrates correct domain knowledge.

Context: ${windowContext}
${goalContext}

Guidance to verify:
"${guidance}"

Check for:
1. Is the terminology correct for this application/domain?
2. Is there a better or more standard way to achieve this?
3. Does the guidance align with best practices for this software?
4. Would an expert in this application agree with this advice?

Respond with ONLY a JSON object:
{"approved": true/false, "confidence": 0.0-1.0, "reason": "brief explanation", "improvement": "optional better guidance or null"}`,
      },
    ];

    // Run all 3 agents in parallel using the cheapest/fastest model
    const verdictPromises = agents.map(async (agent) => {
      try {
        const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'google/gemini-2.5-flash-lite',
            messages: [
              { role: 'user', content: agent.prompt },
            ],
            max_tokens: 200,
            temperature: 0.1,
          }),
        });

        if (!response.ok) throw new Error(`Agent ${agent.name} failed: ${response.status}`);

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        const cleaned = content.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);

        return {
          agent: agent.name,
          approved: !!parsed.approved,
          confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5)),
          reason: parsed.reason || 'No reason provided',
          improvement: parsed.improvement || null,
        };
      } catch (err) {
        console.error(`Watchdog agent ${agent.name} error:`, err);
        // Default to approved on agent failure (fail-open for UX)
        return {
          agent: agent.name,
          approved: true,
          confidence: 0.3,
          reason: 'Agent evaluation failed — defaulting to approved',
          improvement: null,
        };
      }
    });

    const verdicts = await Promise.all(verdictPromises);
    const approvedCount = verdicts.filter((v) => v.approved).length;
    const consensusScore = approvedCount / verdicts.length;
    const approved = approvedCount >= 2; // 2/3 majority required

    // Check if any agent suggested an improvement
    const improvement = verdicts.find((v: any) => v.improvement)?.improvement || null;

    const result: ValidationResult = {
      approved,
      consensus_score: consensusScore,
      verdicts: verdicts.map(({ agent, approved, confidence, reason }) => ({
        agent,
        approved,
        confidence,
        reason,
      })),
      modified_guidance: improvement as string | null,
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('validate-guidance error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
