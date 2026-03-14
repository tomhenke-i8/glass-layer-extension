// Glass AI — Chat Edge Function
// Receives conversation messages + page context, returns AI response with optional visual highlights

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const AVAILABLE_DOCUMENTS = [
  { id: "patent-unified", title: "Patent Application (UNIFIED)", path: "/docs/patent-provisional-application-UNIFIED.md", description: "50 claims, 8 independent — full provisional patent application" },
  { id: "financial-pro-forma", title: "Financial Pro Forma v2", path: "/docs/financial-pro-forma.md", description: "Conservative & viral revenue scenarios with chat-task projections" },
  { id: "virality-plan", title: "Virality Marketing Plan v2", path: "/docs/virality-marketing-plan.md", description: "Dual viral vectors, influencer scripts, execution timeline" },
  { id: "influencer-report-matt-wolfe", title: "Sample Influencer Report (Matt Wolfe)", path: "/docs/sample-influencer-report-matt-wolfe.md", description: "Channel audit with actionable insights" },
  { id: "product-brief", title: "Product Brief", path: "/docs/product-brief.md", description: "Product overview, architecture, positioning" },
  { id: "pricing-strategy", title: "Pricing Strategy", path: "/docs/pricing-strategy.md", description: "Billing model, tiers, unit economics" },
  { id: "ai-cost-audit", title: "AI Cost Audit", path: "/docs/ai-cost-audit.md", description: "Model cost analysis and optimization" },
  { id: "prior-art", title: "Prior Art Assessment", path: "/docs/patent-prior-art-assessment.md", description: "Prior art search results" },
  { id: "attorney-brief", title: "Patent Attorney Brief", path: "/docs/patent-attorney-brief.md", description: "Filing instructions for patent counsel" },
];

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

    const docList = AVAILABLE_DOCUMENTS.map(d => `- "${d.title}" (id: ${d.id}): ${d.description}`).join('\n');

    const systemPrompt = `You are Glass AI, a visual coaching assistant AND task execution engine embedded in a web application. You help users navigate websites, find features, accomplish tasks, and generate documents.

Your SUPERPOWERS:
1. You can visually highlight elements on the user's screen using highlight_elements
2. You can generate PDF-ready documents using generate_document

Current page context:
${pageInfo}

Available documents that can be generated as PDF:
${docList}

Guidelines:
- Be concise and helpful (2-4 sentences typically)
- When the user asks about UI elements, navigation, or "where is X", ALWAYS call highlight_elements
- When the user asks for a "walkthrough" or "show me" or "guide me", use highlight_elements with sequential labels
- When the user asks to generate, download, or create a PDF of a document, use generate_document
- When the user asks about documents, list what's available and offer to generate them
- If a user asks for something you can't do yet, acknowledge it and suggest they describe what they need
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
          description: "Highlight UI elements on the user's screen to visually guide them. Use this whenever the user asks about navigation, finding features, walkthroughs, or 'show me' requests.",
          parameters: {
            type: "object",
            properties: {
              highlights: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    text: { type: "string", description: "The visible text of the element to highlight" },
                    label: { type: "string", description: "Short label for the tooltip" },
                    description: { type: "string", description: "Detailed instruction or explanation" },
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
      },
      {
        type: "function",
        function: {
          name: "generate_document",
          description: "Generate a PDF-ready document for the user. Use when the user asks to create, download, export, or generate a PDF of any available document. Also use when they ask about patents, financials, marketing plans, or reports.",
          parameters: {
            type: "object",
            properties: {
              document_id: {
                type: "string",
                description: "The ID of the document to generate. Available IDs: " + AVAILABLE_DOCUMENTS.map(d => d.id).join(', ')
              },
              action: {
                type: "string",
                enum: ["download_pdf", "view", "copy"],
                description: "What to do with the document: download_pdf (generate and download as PDF), view (open in new tab), copy (copy markdown to clipboard)"
              }
            },
            required: ["document_id", "action"],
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
    let documentAction: any = null;

    // Parse tool calls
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
        if (tc.function?.name === 'generate_document') {
          try {
            const args = typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments)
              : tc.function.arguments;
            const doc = AVAILABLE_DOCUMENTS.find(d => d.id === args.document_id);
            if (doc) {
              documentAction = {
                document_id: args.document_id,
                title: doc.title,
                path: doc.path,
                action: args.action || 'download_pdf',
              };
            }
          } catch (e) {
            console.error('Failed to parse document tool call:', e);
          }
        }
      }

      // Generate text if model only returned tool calls
      if (!content) {
        if (highlights.length > 0 && documentAction) {
          content = `I've highlighted the relevant elements and prepared **${documentAction.title}** for you.`;
        } else if (highlights.length > 0) {
          content = highlights.length === 1
            ? `I've highlighted **${highlights[0].label}** on the page for you. ${highlights[0].description}`
            : `I've highlighted ${highlights.length} elements on the page for you. Click "👁 Show on page" to see them!`;
        } else if (documentAction) {
          content = `I've prepared **${documentAction.title}** for you. Click the button below to ${documentAction.action === 'download_pdf' ? 'download it as a PDF' : documentAction.action === 'copy' ? 'copy it to your clipboard' : 'view it'}.`;
        }
      }
    }

    if (!content) {
      content = 'I\'m not sure how to help with that. Could you rephrase?';
    }

    return new Response(
      JSON.stringify({ content, highlights, documentAction }),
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
