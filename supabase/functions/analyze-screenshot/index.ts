// Glass AI — Analyze Screenshot Edge Function
// Receives a base64 PNG screenshot + active window context
// Sends to Vision AI (Gemini) and returns contextual guidance

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { screenshot_base64, active_window, user_goal } = await req.json();

    if (!screenshot_base64) {
      return new Response(
        JSON.stringify({ error: 'screenshot_base64 is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build context description
    const windowContext = active_window
      ? `The user is currently focused on: "${active_window.title}" (app: ${active_window.processName}, PID: ${active_window.pid}).`
      : 'No active window information available.';

    const goalContext = user_goal
      ? `The user's current goal is: "${user_goal}".`
      : 'The user has not specified a goal. Infer what they might be trying to do.';

    const systemPrompt = `You are Glass AI, a visual coaching assistant. You analyze screenshots of a user's desktop and provide step-by-step guidance.

Your job:
1. Identify what application and screen the user is looking at
2. Understand the current state of the UI
3. Provide the NEXT specific action the user should take
4. Be precise — reference exact button names, menu items, or UI elements you can see

Rules:
- Be concise: 1-2 sentences per step
- Reference visible UI elements by their exact labels
- If you can't determine the context, say so honestly
- Never fabricate UI elements that aren't visible
- Focus on ONE next action, not a full tutorial

${windowContext}
${goalContext}`;

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Call Gemini 2.5 Flash via Lovable AI (supports vision/multimodal)
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${screenshot_base64}`,
                },
              },
              {
                type: 'text',
                text: 'Analyze this screenshot and tell me what the user is looking at and what they should do next.',
              },
            ],
          },
        ],
        max_tokens: 500,
        temperature: 0.3,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API returned ${aiResponse.status}: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const guidance = aiData.choices?.[0]?.message?.content || 'Unable to analyze the screenshot.';

    return new Response(
      JSON.stringify({
        guidance,
        active_window: active_window || null,
        analyzed_at: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('analyze-screenshot error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
