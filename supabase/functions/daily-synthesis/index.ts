// Glass AI — Daily Multi-Agent Synthesis
// Aggregates all data sources (sessions, behavioral memory, summaries)
// Produces a comprehensive daily intelligence briefing
// Uses multi-agent approach: Analyst, Strategist, Wellness Coach

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Auth
    const authHeader = req.headers.get('authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // Gather all data sources in parallel
    const [sessionsResult, memoryResult, summariesResult, reportsResult] = await Promise.all([
      supabase.from('coaching_sessions').select('*').eq('user_id', user.id)
        .gte('created_at', weekAgo).order('created_at', { ascending: false }).limit(50),
      supabase.from('behavioral_memory').select('type, domain, value, label, captured_at')
        .eq('user_id', user.id).gt('expires_at', new Date().toISOString())
        .order('captured_at', { ascending: false }).limit(200),
      supabase.from('memory_summaries').select('*').eq('user_id', user.id)
        .order('summary_month', { ascending: false }).limit(6),
      supabase.from('daily_reports').select('summary, report_date')
        .eq('user_id', user.id).order('report_date', { ascending: false }).limit(3),
    ]);

    const sessions = sessionsResult.data || [];
    const memories = memoryResult.data || [];
    const summaries = summariesResult.data || [];
    const recentReports = reportsResult.data || [];

    // Build data context
    const dataContext = `
## This Week's Sessions (${sessions.length})
${sessions.slice(0, 20).map((s: any) => `- ${s.goal} on ${s.title || s.url} (${s.result}, ${s.completed_steps}/${s.total_steps} steps)`).join('\n') || 'No sessions this week.'}

## Active Memory Items (${memories.length})
Top domains: ${[...new Set(memories.map((m: any) => m.domain).filter(Boolean))].slice(0, 10).join(', ') || 'None'}
Data types: ${[...new Set(memories.map((m: any) => m.type))].join(', ') || 'None'}

## Historical Summaries (${summaries.length} months)
${summaries.map((s: any) => `- ${s.domain}: ${s.visit_count} visits, ${s.raw_row_count} data points (${s.summary_month}). ${s.pattern_summary || ''}`).join('\n') || 'No historical summaries yet.'}

## Recent Reports
${recentReports.map((r: any) => `- ${r.report_date}: ${(r.summary || '').slice(0, 200)}`).join('\n') || 'No recent reports.'}`;

    // Run 3 synthesis agents in parallel
    const agents = [
      {
        name: 'Analyst',
        prompt: `You are the Analyst Agent for Glass AI's daily synthesis. Analyze the user's digital activity data and identify:
1. Key patterns and trends (what's increasing/decreasing)
2. Anomalies or unusual behavior
3. Cross-domain connections (how activity in one area relates to another)
4. Efficiency metrics and bottlenecks

${dataContext}

Return JSON: {"patterns": ["pattern1", ...], "anomalies": ["anomaly1", ...], "connections": ["connection1", ...], "efficiency_score": 0-100, "key_insight": "most important finding"}`,
      },
      {
        name: 'Strategist',
        prompt: `You are the Strategist Agent for Glass AI's daily synthesis. Based on the user's activity data, provide:
1. Actionable recommendations for tomorrow
2. Tools or services that could help
3. Automation opportunities
4. Long-term strategic observations

${dataContext}

Return JSON: {"recommendations": ["rec1", ...], "tools": ["tool: why", ...], "automations": ["automation idea", ...], "strategic_insight": "long-term observation"}`,
      },
      {
        name: 'Wellness Coach',
        prompt: `You are the Wellness Coach Agent for Glass AI's daily synthesis. Evaluate the user's digital wellbeing:
1. Screen time and browsing patterns
2. Signs of stress or overwork
3. Positive habits to reinforce
4. Gentle suggestions for balance

Be warm and encouraging, not preachy.

${dataContext}

Return JSON: {"wellbeing_score": 0-100, "positive_habits": ["habit1", ...], "concerns": ["concern1", ...], "suggestion": "one key wellness suggestion"}`,
      },
    ];

    const agentResults = await Promise.all(
      agents.map(async (agent) => {
        try {
          const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${LOVABLE_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'google/gemini-2.5-flash',
              messages: [{ role: 'user', content: agent.prompt }],
              max_tokens: 800,
              temperature: 0.3,
            }),
          });

          if (!response.ok) throw new Error(`${agent.name} failed: ${response.status}`);
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content || '{}';
          const cleaned = content.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
          return { name: agent.name, data: JSON.parse(cleaned) };
        } catch (err) {
          console.error(`${agent.name} error:`, err);
          return { name: agent.name, data: {} };
        }
      })
    );

    // Synthesize the 3 agent outputs into a final briefing
    const analyst = agentResults.find(a => a.name === 'Analyst')?.data || {};
    const strategist = agentResults.find(a => a.name === 'Strategist')?.data || {};
    const wellness = agentResults.find(a => a.name === 'Wellness Coach')?.data || {};

    // Generate final unified briefing
    const synthesisPrompt = `You are the Chairman Agent. Synthesize these 3 agent reports into a concise daily intelligence briefing for the user.

Analyst findings: ${JSON.stringify(analyst)}
Strategist recommendations: ${JSON.stringify(strategist)}
Wellness assessment: ${JSON.stringify(wellness)}

Write a warm, conversational markdown briefing (3-5 paragraphs) that weaves together the most important insights. End with 3 bullet-point action items for tomorrow. Be specific and actionable.`;

    const synthesisResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [{ role: 'user', content: synthesisPrompt }],
        max_tokens: 1000,
        temperature: 0.4,
      }),
    });

    let briefing = 'Unable to generate synthesis.';
    if (synthesisResponse.ok) {
      const sd = await synthesisResponse.json();
      briefing = sd.choices?.[0]?.message?.content || briefing;
    }

    const result = {
      date: today,
      briefing,
      analyst,
      strategist,
      wellness,
      data_sources: {
        sessions_analyzed: sessions.length,
        memory_items: memories.length,
        historical_months: summaries.length,
      },
      generated_at: new Date().toISOString(),
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('daily-synthesis error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
