// Glass AI — Chat Edge Function
// Receives conversation messages + page context, returns AI response with optional visual highlights

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, pageContext } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'messages array is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const pageInfo = pageContext
      ? `The user is currently on: "${pageContext.title}" (${pageContext.url}). Visible navigation links: ${pageContext.navLinks?.join(', ') || 'unknown'}. Visible buttons: ${pageContext.buttons?.join(', ') || 'unknown'}.`
      : 'No page context available.';

    const systemPrompt = `You are Glass AI, a visual coaching assistant embedded in a web application. You help users navigate websites, find features, and accomplish tasks.

Your SUPERPOWER: You can visually highlight elements on the user's screen. When a user asks about something on the page, you MUST use the highlight_elements tool to point to relevant elements. This is your core purpose — you are a VISUAL layer.

Current page context:
${pageInfo}

Guidelines:
- Be concise and helpful (2-4 sentences typically)
- When the user asks about UI elements, navigation, or "where is X", ALWAYS call highlight_elements to show them
- When the user asks for a "walkthrough" or "show me" or "guide me", use highlight_elements with sequential numbered labels
- Match element text from the page context (navLinks, buttons) to highlight the right things
- If you can't find the exact element, highlight the closest match and explain
- Be warm and professional
- Never give the same generic response twice`;

    const aiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    const tools = [
      {
        type: "function",
        function: {
          name: "highlight_elements",
          description: "Highlight UI elements on the user's screen to visually guide them. Use this whenever the user asks about navigation, finding features, walkthroughs, or 'show me' requests. Each highlight gets a tooltip with a label and description.",
          parameters: {
            type: "object",
            properties: {
              highlights: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    text: { type: "string", description: "The visible text of the element to highlight (must match text on the page)" },
                    label: { type: "string", description: "Short label shown in the highlight tooltip (e.g. 'Step 1', 'Click Here', 'Your Account')" },
                    description: { type: "string", description: "Detailed instruction or explanation shown in the tooltip" },
                  },
                  required: ["text", "label", "description"],
                  additionalProperties: false
                }
              }
            },
            required: ["highlights"],
            additionalProperties: false
          }
        }
      }
    ];

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: aiMessages,
        tools,
        max_tokens: 800,
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'rate_limit', message: 'Rate limit exceeded. Please wait a moment and try again.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'credits_exhausted', message: 'AI credits exhausted. Please add credits in your workspace settings to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI API returned ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const choice = aiData.choices?.[0];
    const message = choice?.message;

    let content = message?.content || '';
    let highlights: any[] = [];

    // Parse tool calls for highlights
    if (message?.tool_calls && message.tool_calls.length > 0) {
      for (const tc of message.tool_calls) {
        if (tc.function?.name === 'highlight_elements') {
          try {
            const args = typeof tc.function.arguments === 'string' 
              ? JSON.parse(tc.function.arguments) 
              : tc.function.arguments;
            highlights = args.highlights || [];
          } catch (e) {
            console.error('Failed to parse highlight tool call:', e);
          }
        }
      }

      // If the model only returned tool calls with no text, generate a follow-up
      if (!content && highlights.length > 0) {
        content = highlights.length === 1
          ? `I've highlighted **${highlights[0].label}** on the page for you. ${highlights[0].description}`
          : `I've highlighted ${highlights.length} elements on the page for you. Click "👁 Show on page" to see them!`;
      }
    }

    if (!content) {
      content = 'I\'m not sure how to help with that. Could you rephrase?';
    }

    return new Response(
      JSON.stringify({ content, highlights }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('chat error:', error);
    return new Response(
      JSON.stringify({ error: 'server_error', message: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
