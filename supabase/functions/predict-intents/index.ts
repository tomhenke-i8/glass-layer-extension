// Glass AI — Proactive Preprocessing Edge Function
// Predicts top user intents based on active window context
// Results are cached client-side in IndexedDB for sub-100ms response

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { active_window, recent_actions } = await req.json();

    if (!active_window?.title) {
      return new Response(
        JSON.stringify({ error: 'active_window with title is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const recentContext = recent_actions?.length
      ? `\nRecent user actions:\n${recent_actions.map((a: string) => `- ${a}`).join('\n')}`
      : '';

    const prompt = `Given this active window context, predict the top 5 most likely user intents/goals.

Active Window: "${active_window.title}"
Application: "${active_window.processName || 'unknown'}"
${recentContext}

Return a JSON array of objects with this structure:
[
  {
    "intent": "Short intent description",
    "confidence": 0.0-1.0,
    "guidance_preview": "One-line preview of what guidance you'd give",
    "category": "navigation|configuration|creation|troubleshooting|learning"
  }
]

Rules:
- Order by confidence (highest first)
- Be specific to the application and window title
- Confidence should reflect how likely this intent is
- Return ONLY the JSON array, no other text`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: [
          { role: 'system', content: 'You are an intent prediction engine. Return only valid JSON arrays.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 600,
        temperature: 0.2,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      throw new Error(`AI API returned ${aiResponse.status}: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const rawContent = aiData.choices?.[0]?.message?.content || '[]';

    // Parse JSON from response (handle markdown code blocks)
    let intents;
    try {
      const cleaned = rawContent.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      intents = JSON.parse(cleaned);
    } catch {
      console.error('Failed to parse intents:', rawContent);
      intents = [];
    }

    return new Response(
      JSON.stringify({
        intents: intents.slice(0, 5),
        window_key: `${active_window.processName}::${active_window.title}`,
        predicted_at: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('predict-intents error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
