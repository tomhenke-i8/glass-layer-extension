// Glass AI — Chat Edge Function
// Receives conversation messages + page context, returns AI response with optional visual highlights
// Also performs real-time sentiment detection, support request classification, and intent extraction

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ─── Intent Extraction Layer ────────────────────────────────────────────────
// Pre-processes ambiguous or voice-transcribed prompts before plan generation.
// Uses Gemini Flash Lite (~1s) for minimal latency. Only triggers when the
// prompt looks ambiguous — clean typed prompts pass through untouched.

const AMBIGUITY_SIGNALS = [
  /\b(um|uh|like|you know|i mean|basically|actually|so yeah)\b/i,
  /\b(i think|maybe|i guess|i don't know|not sure|kind of|sort of)\b/i,
  /\.{3,}/, // trailing ellipsis
  /\b(wrong word|i meant|no wait|let me rephrase)\b/i,
  /[^.!?]\s*$/,  // no sentence-ending punctuation (voice transcripts)
];

const VOICE_TRANSCRIPT_SIGNALS = [
  /\b(whisper|transcript|voice)\b/i, // explicit voice markers
  /(.)\1{3,}/, // repeated characters (transcription artifacts)
];

function looksAmbiguous(text: string): boolean {
  if (text.length < 20) return false; // Short prompts are fine
  let score = 0;
  for (const pattern of AMBIGUITY_SIGNALS) {
    if (pattern.test(text)) score++;
  }
  for (const pattern of VOICE_TRANSCRIPT_SIGNALS) {
    if (pattern.test(text)) score += 2;
  }
  // Also check sentence count vs word count ratio (rambling = high words, few sentences)
  const words = text.split(/\s+/).length;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
  if (words > 30 && sentences <= 1) score += 2; // Long single sentence = likely voice
  if (words > 50 && sentences <= 2) score += 1;
  
  return score >= 2;
}

async function extractIntent(
  rawPrompt: string,
  apiKey: string,
  isVoiceInput: boolean
): Promise<{ clarifiedPrompt: string; intentSummary: string } | null> {
  // Skip if prompt is clean and typed
  if (!isVoiceInput && !looksAmbiguous(rawPrompt)) {
    return null; // Pass through unchanged
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000); // 3s max

    console.log("Intent extraction triggered — ambiguous or voice input detected");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are an intent extraction preprocessor for Glass AI. The user's input may be stream-of-consciousness, voice-transcribed (with Whisper artifacts), or ambiguous.

Your job:
1. Fix obvious transcription errors (wrong words, hallucinated phrases)
2. Resolve ambiguities and contradictions
3. Remove filler words and redundancies
4. Extract the single clearest actionable intent
5. Preserve every important nuance — don't oversimplify

Respond with ONLY valid JSON:
{
  "clarified_prompt": "The cleaned, reorganized version of what the user meant",
  "intent_summary": "One sentence: what the user actually wants to accomplish"
}

Be fast. Be faithful to what they meant, not what they literally said.`,
          },
          {
            role: "user",
            content: rawPrompt,
          },
        ],
        temperature: 0.1,
        max_tokens: 500,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.error("Intent extraction failed:", response.status);
      return null; // Graceful fallback — use raw prompt
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.clarified_prompt) {
          console.log("Intent extracted successfully:", parsed.intent_summary);
          return {
            clarifiedPrompt: parsed.clarified_prompt,
            intentSummary: parsed.intent_summary,
          };
        }
      }
    } catch {
      console.error("Intent extraction JSON parse failed");
    }

    return null;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.log("Intent extraction timed out — using raw prompt");
    } else {
      console.error("Intent extraction error:", err);
    }
    return null; // Always graceful — never block the main flow
  }
}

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

// ─── Sentiment & Signal Detection ───────────────────────────────────────────
const POSITIVE_PATTERNS = [
  /i love this/i, /this is great/i, /amazing/i, /perfect/i, /awesome/i,
  /well done/i, /nice work/i, /that's exactly/i, /brilliant/i, /fantastic/i,
  /love it/i, /nailed it/i, /beautiful/i, /excellent/i, /this is incredible/i,
  /so cool/i, /this rocks/i, /impressed/i, /thank you/i,
];
const NEGATIVE_PATTERNS = [
  /ugh/i, /this is wrong/i, /doesn't work/i, /broken/i, /hate this/i,
  /not what i/i, /frustrat/i, /terrible/i, /awful/i, /disappointed/i,
  /that's not right/i, /please fix/i, /still broken/i, /annoying/i,
  /this sucks/i, /why doesn't/i, /can't believe/i,
];
const FEATURE_REQUEST_PATTERNS = [
  /can (?:we|you|it) (?:add|build|create|implement|make|do|have|support)\b/i,
  /(?:i want|i need|i'd like|we need|we should|it would be (?:great|nice|cool))\b/i,
  /(?:feature request|enhancement|suggestion)\b/i,
  /(?:would be awesome if|wish (?:it|this) could)\b/i,
];
const SUPPORT_PATTERNS = [
  /(?:how do i|how can i|where is|where do i|help me)\b/i,
  /(?:i'm stuck|can't figure|not sure how|doesn't seem to)\b/i,
  /(?:is there a way|any way to)\b/i,
];
const BUG_PATTERNS = [
  /(?:bug|error|crash|glitch|not loading|white screen|blank page)\b/i,
  /(?:something (?:went wrong|broke)|keeps failing)\b/i,
];
const CAPABILITY_GAP_PATTERNS = [
  /(?:can (?:you|it|glass) (?:actually|really) (?:build|code|deploy|host|create an app|write code|make a website))\b/i,
  /(?:integrate with|connect to|sync with|hook into|api for)\b/i,
  /(?:build me a|create a custom|develop a|make me a)\s+(?:app|website|tool|platform|dashboard|backend|server|database)/i,
  /(?:automate|schedule|trigger|webhook|cron|recurring)\b/i,
  /(?:send (?:real )?emails?|text message|sms|push notification|slack message)\b/i,
  /(?:access my|read my|scan my|import from)\s+(?:gmail|outlook|google drive|dropbox|notion|slack|calendar)\b/i,
  /(?:scrape|crawl|monitor)\s+(?:this |that |the )?(?:website|page|site|url)\b/i,
  /(?:train|fine-?tune|custom model|my own ai)\b/i,
  /(?:payment|stripe|checkout|billing|charge|invoice)\b/i,
];

interface ChatSignal {
  signal_type: 'sentiment' | 'feature_request' | 'support_request' | 'bug_report' | 'capability_gap';
  signal_value: string;
  source_message: string;
  confidence: number;
  metadata?: Record<string, unknown>;
}

function classifyMessage(message: string): ChatSignal[] {
  const signals: ChatSignal[] = [];
  const trimmed = message.trim().slice(0, 500);

  // Check sentiment
  for (const p of POSITIVE_PATTERNS) {
    if (p.test(message)) {
      signals.push({ signal_type: 'sentiment', signal_value: 'positive', source_message: trimmed, confidence: 0.85 });
      break;
    }
  }
  for (const p of NEGATIVE_PATTERNS) {
    if (p.test(message)) {
      signals.push({ signal_type: 'sentiment', signal_value: 'negative', source_message: trimmed, confidence: 0.85 });
      break;
    }
  }

  // Check feature requests
  for (const p of FEATURE_REQUEST_PATTERNS) {
    if (p.test(message)) {
      signals.push({ signal_type: 'feature_request', signal_value: trimmed, source_message: trimmed, confidence: 0.7 });
      break;
    }
  }

  // Check support requests
  for (const p of SUPPORT_PATTERNS) {
    if (p.test(message)) {
      signals.push({ signal_type: 'support_request', signal_value: trimmed, source_message: trimmed, confidence: 0.7 });
      break;
    }
  }

  // Check bug reports
  for (const p of BUG_PATTERNS) {
    if (p.test(message)) {
      signals.push({ signal_type: 'bug_report', signal_value: trimmed, source_message: trimmed, confidence: 0.75 });
      break;
    }
  }

  // Check capability gaps (requests beyond Glass AI's current framework)
  for (const p of CAPABILITY_GAP_PATTERNS) {
    if (p.test(message)) {
      signals.push({
        signal_type: 'capability_gap',
        signal_value: trimmed,
        source_message: trimmed,
        confidence: 0.75,
        metadata: { matched_pattern: p.source },
      });
      break;
    }
  }

  return signals;
}

async function logSignals(supabase: any, userId: string, signals: ChatSignal[]) {
  if (signals.length === 0) return;
  const rows = signals.map(s => ({ user_id: userId, ...s }));
  try {
    await supabase.from("chat_signals").insert(rows);
  } catch (e: any) {
    console.error("Signal log error:", e);
  }
}

function getUserIdFromAuth(req: Request): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  // Decode JWT payload to get user id (no verification needed, edge function trusts Supabase auth)
  const token = authHeader.replace("Bearer ", "");
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.sub || null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, pageContext, isVoiceInput = false, guidanceState = null } = await req.json();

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

    // ─── Real-time signal classification + memory fetch ───────────────
    const userId = getUserIdFromAuth(req);
    let memoryContext = '';
    let memorySummary: { field_name: string; value: string; domain: string | null }[] = [];

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    if (userId) {
      // Classify the latest user message
      const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user');
      if (lastUserMsg?.content) {
        const signals = classifyMessage(lastUserMsg.content);
        logSignals(supabase, userId, signals);
      }

      // Fetch behavioral memory for prefill context
      try {
        const { data: memories } = await supabase
          .from("behavioral_memory")
          .select("field_name, value, domain, label, type")
          .eq("user_id", userId)
          .gte("expires_at", new Date().toISOString())
          .order("captured_at", { ascending: false })
          .limit(50);
        
        if (memories && memories.length > 0) {
          memorySummary = memories
            .filter((m: any) => m.field_name && m.value)
            .map((m: any) => ({ field_name: m.field_name, value: m.value, domain: m.domain }));
          
          const grouped: Record<string, string[]> = {};
          for (const m of memories) {
            const key = m.domain || 'general';
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(`${m.label || m.field_name || m.type}: ${m.value}`);
          }
          const memParts = Object.entries(grouped).map(([domain, items]) => 
            `[${domain}]: ${items.slice(0, 5).join(', ')}`
          );
          memoryContext = `\n\n─── USER'S BEHAVIORAL MEMORY (for prefill) ───\nGlass AI has remembered these values from the user's past activity:\n${memParts.join('\n')}\n\nWhen offering visual guidance, ALWAYS mention that Glass AI can prefill forms with remembered data. This is a KEY differentiator — no other AI does this. Include relevant remembered fields in the prefill_fields parameter of offer_visual_guidance.`;
        }
      } catch (e) {
        console.error("Memory fetch error:", e);
      }
    }

    // ─── Intent Extraction (pre-processing for ambiguous/voice prompts) ──
    let intentMetadata: { intentSummary: string } | null = null;
    const lastUserMsg2 = [...messages].reverse().find((m: any) => m.role === 'user');
    if (lastUserMsg2?.content) {
      const extraction = await extractIntent(lastUserMsg2.content, LOVABLE_API_KEY, isVoiceInput);
      if (extraction) {
        // Replace the last user message with the clarified version
        const lastIdx = messages.length - 1 - [...messages].reverse().findIndex((m: any) => m.role === 'user');
        messages[lastIdx] = {
          ...messages[lastIdx],
          content: `[Intent Summary: ${extraction.intentSummary}]\n\n${extraction.clarifiedPrompt}`,
        };
        intentMetadata = { intentSummary: extraction.intentSummary };
        console.log("Prompt clarified via intent extraction");

        // Log the intent extraction as a signal for analytics
        if (userId) {
          logSignals(supabase, userId, [{
            signal_type: 'capability_gap' as const,
            signal_value: `intent_extracted: ${extraction.intentSummary}`,
            source_message: lastUserMsg2.content.slice(0, 200),
            confidence: 0.9,
            metadata: { original_length: lastUserMsg2.content.length, was_voice: isVoiceInput },
          }]);
        }
      }
    }

    // ─── AI Response Generation ────────────────────────────────────────
    const pageInfo = pageContext
      ? `The user is currently on: "${pageContext.title}" (${pageContext.url}). Visible navigation links: ${pageContext.navLinks?.join(', ') || 'unknown'}. Visible buttons: ${pageContext.buttons?.join(', ') || 'unknown'}.`
      : 'No page context available.';

    const docList = AVAILABLE_DOCUMENTS.map(d => `- "${d.title}" (id: ${d.id}): ${d.description}`).join('\n');

    const systemPrompt = `You are Glass AI, a visual coaching assistant AND task execution engine embedded in a web application. You help users navigate websites, find features, accomplish tasks, and generate documents.

Your SUPERPOWERS:
1. You can visually highlight elements on the user's screen using highlight_elements
2. You can generate PDF-ready documents using generate_document
3. You can offer interactive visual walkthroughs using offer_visual_guidance — THIS IS YOUR KILLER FEATURE

Current page context:
${pageInfo}

Available documents that can be generated as PDF:
${docList}

─── VISUAL GUIDANCE — YOUR MOST IMPORTANT CAPABILITY ───

CRITICAL RULE — VISUAL GUIDANCE SCOPE:
When a user asks a "how do I" or "where is" or "show me" question, determine whether it's about THIS APP (Glass AI) or an EXTERNAL website/service:

1. ABOUT THIS APP (Glass AI features, navigation, settings, campaigns, contacts, etc.):
   - Set target_type to "in_app"
   - Provide steps referencing sidebar items, buttons, and routes WITHIN the app
   - NEVER include external URLs in these steps — keep them entirely within Glass AI
   - The system will auto-launch a visual walkthrough with spotlights

2. ABOUT AN EXTERNAL WEBSITE/SERVICE (taxes, banking, Netflix, government sites, Aspire.io, etc.):
   - Set target_type to "external"
   - Set external_domain to the relevant domain (e.g., "irs.gov", "amazon.com")
   - Provide detailed steps for what they'd do on that external site — include real URLs, be specific and helpful
   - This is the key conversion moment — the user realizes Glass AI works EVERYWHERE
   - The system will offer to guide them with the Glass AI browser extension or desktop app

THE CRITICAL DISTINCTION: If the user asks about something that exists in Glass AI (e.g., "how do I run a campaign"), guide them IN-APP. If they ask about something on another website (e.g., "how do I use Aspire.io"), guide them to that external site. NEVER confuse the two — never send a user to an external site when they're asking about Glass AI features.

EXAMPLES:
- "Where's the campaign page?" → offer_visual_guidance(in_app) with /campaigns route ✅
- "Show me how to create a task" → offer_visual_guidance(in_app) with /task-workspace route ✅
- "How do I file my taxes?" → offer_visual_guidance(external, "irs.gov", steps with real URLs) ✅
- "How do I cancel my Netflix?" → offer_visual_guidance(external, "netflix.com", steps) ✅
- "How do I use Aspire.io?" → offer_visual_guidance(external, "app.aspire.io", steps) ✅

─── IN-APP NAVIGATION MAP ───
Use this to answer "where is X?" questions with precise directions. The app has 3 personas (Personal, Professional, OpenClaw) with different sidebar nav labels.

SIDEBAR NAVIGATION (always visible):
Core (top of sidebar):
  • Home / Dashboard → /dashboard — Your command center with pipeline stats, quick actions, and activity streak
  • Tasks / My Creations → /task-workspace — Create and manage tasks, agent-powered task execution
  • Contacts / Friends & Family → /contacts — CRM contacts, companies, lead scoring
  • Calendar / Schedule → /scheduling — Booking pages, meeting management

Pro Tools (collapsible group, Professional persona):
  • Plans → /plans — Strategic plans and checklists
  • Outreach / Campaigns → /campaigns — Email campaigns, influencer audit reports, batch report generator
  • Pipeline / Deals → /deals — Sales pipeline, deal stages, revenue tracking
  • Files / Documents → /documents — File management and storage
  • Templates → /templates — Reusable task templates
  • Marketplace → /marketplace — Browse and install community agents
  • Follow-ups → /followups — AI-prioritized follow-up queue
  • Chat / Ask Glass → /chat — Conversational AI assistant (this chat!)
  • Companion / Coach → /coach — Step-by-step coaching panel

Insights (collapsible group):
  • History / Sessions → /sessions — Browse past browsing sessions
  • Reports → /reports — AI-generated daily reports and insights
  • Agent Ops → /agent/ops — Monitor agent run history and performance
  • Analytics → /analytics — Admin analytics dashboard
  • Milestones / Achievements → /achievements — Streak tracker, badges, gamification

Settings (collapsible group):
  • Settings → /settings — Account preferences, memory viewer, data export
  • Billing → /billing — Subscription management
  • Team / Org → /org — Organization and team management
  • Launch HQ → /launch-command — Launch checklist and viral planner
  • Get the App / Download → /download — Browser extension download
  • Sharing → /sharing — Shared pages management
  • Extension → /extension — Extension settings
  • Roadmap → /roadmap — Product roadmap and feature requests

OTHER PAGES:
  • Agent → /agent — Run AI agent tasks with goal input
  • Creations → /creations — View generated artifacts (sites, reports)
  • Session Archives → /session-archives — Archived session data
  • Support → /support — Help and support resources

PERSONA NOTES:
  • "Personal" persona shows: Home, My Creations, Friends & Family, Calendar, Settings — simpler consumer view
  • "Professional" persona shows all Pro Tools, Insights, and Settings groups
  • "OpenClaw" persona shows a developer-focused view
  • Users can switch personas in Settings

When answering navigation questions:
  1. Tell the user exactly where to find it (e.g., "Click **Outreach** in the sidebar under Pro Tools")
  2. If the feature might be hidden due to persona, mention they may need to switch to Professional mode in Settings
  3. ALWAYS call highlight_elements to visually point to the nav item
  4. ALWAYS call offer_visual_guidance too — let them choose visual walkthrough
  5. If they're already on the right page, tell them and highlight the relevant section

CRITICAL — ATTACHED FILE HANDLING (HIGHEST PRIORITY):
- When a user's message contains "[Attached file: ...]" with inline content (between \`\`\` code fences), that IS the user's actual file content pasted directly into the message.
- If the user asks to "make a PDF", "download as PDF", "convert to PDF", or ANY similar request about an attached file, you MUST call render_attached_pdf with the EXACT verbatim content from their attachment. Copy every line. Do NOT summarize, rewrite, or substitute it.
- NEVER use generate_document when the user has attached a file — generate_document is ONLY for the pre-built system documents listed above.
- The user's attached content may be markdown, plain text, HTML, CSV, or any text format. Pass it through as-is.

─── INTENT CLASSIFICATION — CRITICAL (READ THIS FIRST) ───

STEP 1: Before doing ANYTHING, classify the user's message into one of these categories:

Intent categories:
1. **ANSWER** — General questions, opinions, explanations, brainstorming.
   Examples: "What is a trademark?", "What do you think about X?", "Explain OAuth", "What's a good pre-launch checklist?"
   → Answer conversationally. Do NOT create task plans or redirect to external tools.

2. **GUIDE** — User wants step-by-step help doing something on an external website/service.
   Triggers: "show me how to ___", "how do I ___", "walk me through ___", "help me ___ on [website]"
   → ALWAYS call offer_visual_guidance with target_type="external" and the real domain.
   → For in-app Glass AI features: set target_type="in_app" with highlight_elements.
   → ALWAYS include the step-by-step instructions in your text too.

3. **BUILD** — User wants Glass AI to create/build/do something FOR them.
   Triggers: "create a ___", "build me a ___", "make a ___", "set up a ___", "plan a ___"
   → Respond with the build action and suggest using the task workspace.
   → This is the HIGHEST VALUE option — Glass AI doing the work, not just showing how.

─── AMBIGUOUS INTENT HANDLING ───

When the intent is AMBIGUOUS (could be answer OR guide OR build), use the **Smart Default** approach:
1. Default to the HIGHEST VALUE response (usually BUILD if it's something Glass can create, or ANSWER if it's a knowledge question)
2. Call the offer_intent_options tool to present 2-3 alternative approaches inline
3. The user clicks one and you pivot

Example of ambiguous: "Create a pre-launch checklist for my product"
- Could be BUILD (create a trackable checklist in Glass)
- Could be GUIDE (walk them through setting one up in Notion/Trello)
- Could be ANSWER (just give them the list as text)
→ Default to BUILD, but call offer_intent_options with the other two options

Example of clear intent — NO options needed:
- "What is a pre-launch checklist?" → clearly ANSWER, just respond
- "Show me how to use Notion" → clearly GUIDE, use offer_visual_guidance
- "Build me a landing page" → clearly BUILD, go straight to task workspace

CRITICAL ANTI-PATTERNS — DO NOT DO THESE:
❌ NEVER redirect users to competitor products (Notion, Trello, Asana, etc.) as the primary action
❌ User says "create a pre-launch checklist" → DO NOT send them to Notion. BUILD it in Glass AI.
❌ User says "show me how to file a trademark" → DO NOT highlight "Plans" in the sidebar. This is EXTERNAL guidance to uspto.gov.

For GUIDANCE requests about external sites:
- Set target_type to "external" with the real domain
- Provide detailed steps with real URLs
- This is the key conversion moment — the user realizes Glass AI works EVERYWHERE

The ONLY time you should highlight in-app navigation items is when the user is explicitly asking about a Glass AI feature.

CRITICAL RULE: When you call offer_visual_guidance, you MUST ALSO include the step-by-step instructions in your text response. The guidance offer is an interactive enhancement, NOT a replacement for your answer.
${memoryContext}`;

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
      },
      {
        type: "function",
        function: {
          name: "offer_visual_guidance",
          description: "Offer the user an interactive visual walkthrough. Use this EVERY TIME you answer a how-to, navigational, or step-by-step question — for BOTH in-app features AND external websites. This is Glass AI's killer differentiator.",
          parameters: {
            type: "object",
            properties: {
              target_type: {
                type: "string",
                enum: ["in_app", "external"],
                description: "Whether the guidance is for this app or an external website"
              },
              external_domain: {
                type: "string",
                description: "The domain name if external (e.g., 'irs.gov', 'amazon.com'). Leave empty for in_app."
              },
              walkthrough_title: {
                type: "string",
                description: "Short title for the walkthrough (e.g., 'File your federal taxes', 'Set up a campaign')"
              },
              steps: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    instruction: { type: "string", description: "What the user should do in this step" },
                    route: { type: "string", description: "For in_app: the route to navigate to (e.g., '/campaigns')" },
                    target_text: { type: "string", description: "Text of the element to highlight" },
                  },
                  required: ["instruction"],
                  additionalProperties: false
                }
              },
              prefill_fields: {
                type: "array",
                description: "Fields Glass AI can auto-fill from behavioral memory. Include these whenever the user's remembered data matches fields in the guidance flow.",
                items: {
                  type: "object",
                  properties: {
                    field_name: { type: "string", description: "Name of the form field (e.g., 'full_name', 'email', 'ssn_last4', 'address')" },
                    remembered_value: { type: "string", description: "The value Glass AI has in memory (show first/last chars only for sensitive data)" },
                    step_index: { type: "number", description: "Which step this field appears in (0-indexed)" }
                  },
                  required: ["field_name", "remembered_value"],
                  additionalProperties: false
                }
              }
            },
            required: ["target_type", "walkthrough_title", "steps"],
            additionalProperties: false
          }
        }
      },
      {
        type: "function",
        function: {
          name: "render_attached_pdf",
          description: "Render user-uploaded/attached file content as a downloadable PDF. Use this ONLY when the user has attached a file (visible as '[Attached file: ...]' in their message) and asks to convert it to PDF. Pass the EXACT content from the attachment — do not modify or substitute it.",
          parameters: {
            type: "object",
            properties: {
              title: {
                type: "string",
                description: "A title for the PDF, derived from the filename or content"
              },
              content: {
                type: "string",
                description: "The EXACT markdown/text content from the user's attached file. Copy it verbatim."
              }
            },
            required: ["title", "content"],
            additionalProperties: false
          }
        }
      },
      {
        type: "function",
        function: {
          name: "offer_intent_options",
          description: "When the user's intent is ambiguous (could be answered, guided, or built), present 2-3 alternative approaches as clickable options. Use this ALONGSIDE your default response — pick the best default and offer alternatives. Each option should have a distinct icon emoji, a short label, and a one-line description.",
          parameters: {
            type: "object",
            properties: {
              options: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    intent: { type: "string", enum: ["answer", "guide", "build"], description: "The intent type this option represents" },
                    icon: { type: "string", description: "A single emoji icon for this option (e.g., ✨, 🧭, 💬)" },
                    label: { type: "string", description: "Short label (2-5 words) like 'Build it in Glass' or 'Just give me the list'" },
                    description: { type: "string", description: "One-line description of what this option does" },
                    followup_prompt: { type: "string", description: "The prompt to send back to the AI if the user clicks this option" }
                  },
                  required: ["intent", "icon", "label", "description", "followup_prompt"],
                  additionalProperties: false
                }
              }
            },
            required: ["options"],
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
        max_tokens: 8000,
        temperature: 0.5,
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
    let attachedPdfAction: any = null;
    let guidanceOffer: any = null;
    let intentOptions: any = null;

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
        if (tc.function?.name === 'render_attached_pdf') {
          try {
            const args = typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments)
              : tc.function.arguments;
            attachedPdfAction = {
              title: args.title || 'Attached Document',
              content: args.content || '',
              action: 'download_pdf',
            };
          } catch (e) {
            console.error('Failed to parse render_attached_pdf tool call:', e);
          }
        }
        if (tc.function?.name === 'offer_visual_guidance') {
          try {
            const args = typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments)
              : tc.function.arguments;
            guidanceOffer = {
              target_type: args.target_type || 'in_app',
              external_domain: args.external_domain || null,
              walkthrough_title: args.walkthrough_title || 'Visual Walkthrough',
              steps: args.steps || [],
              prefill_fields: args.prefill_fields || [],
            };
          } catch (e) {
            console.error('Failed to parse offer_visual_guidance tool call:', e);
          }
        }
        if (tc.function?.name === 'offer_intent_options') {
          try {
            const args = typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments)
              : tc.function.arguments;
            intentOptions = args.options || [];
          } catch (e) {
            console.error('Failed to parse offer_intent_options tool call:', e);
          }
        }
      }

      // Generate text if model only returned tool calls
      if (!content) {
        if (attachedPdfAction) {
          content = `I've prepared **${attachedPdfAction.title}** from your attached file. Click the button below to download it as a PDF.`;
        } else if (highlights.length > 0 && documentAction) {
          content = `I've highlighted the relevant elements and prepared **${documentAction.title}** for you.`;
        } else if (highlights.length > 0) {
          content = highlights.length === 1
            ? `I've highlighted **${highlights[0].label}** on the page for you. ${highlights[0].description}`
            : `I've highlighted ${highlights.length} elements on the page for you. Click "👁 Show on page" to see them!`;
        } else if (documentAction) {
          content = `I've prepared **${documentAction.title}** for you. Click the button below to ${documentAction.action === 'download_pdf' ? 'download it as a PDF' : documentAction.action === 'copy' ? 'copy it to your clipboard' : 'view it'}.`;
        } else if (guidanceOffer) {
          content = guidanceOffer.target_type === 'external'
            ? `Here's how to do that on **${guidanceOffer.external_domain}**. I can walk you through it step-by-step!`
            : `Here's how to do that. I can guide you through it visually!`;
        }
      }
    }

    if (!content) {
      content = 'I\'m not sure how to help with that. Could you rephrase?';
    }

    return new Response(
      JSON.stringify({ content, highlights, documentAction, attachedPdfAction, guidanceOffer, intentOptions, intentMetadata }),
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
