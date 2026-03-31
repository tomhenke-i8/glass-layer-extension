import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// ─── Intent Extraction (shared with chat function) ──────────────────
function looksAmbiguous(text: string): boolean {
  if (text.length < 20) return false;
  const AMBIGUITY_SIGNALS = [
    /\b(um|uh|like|you know|i mean|basically|actually|so yeah)\b/i,
    /\b(i think|maybe|i guess|i don't know|not sure|kind of|sort of)\b/i,
    /\.{3,}/,
    /\b(wrong word|i meant|no wait|let me rephrase)\b/i,
    /[^.!?]\s*$/,
  ];
  let score = 0;
  for (const p of AMBIGUITY_SIGNALS) { if (p.test(text)) score++; }
  const words = text.split(/\s+/).length;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim()).length;
  if (words > 30 && sentences <= 1) score += 2;
  if (words > 50 && sentences <= 2) score += 1;
  return score >= 2;
}

async function extractGoalIntent(goal: string, apiKey: string): Promise<string> {
  if (!looksAmbiguous(goal)) return goal;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    console.log("Plan-steps: intent extraction triggered for ambiguous goal");
    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: "You are an intent clarifier. Given an ambiguous user goal (possibly voice-transcribed), return ONLY the single clearest, most actionable version of what they want to accomplish. One sentence. No JSON, no explanation." },
          { role: "user", content: goal },
        ],
        temperature: 0.1,
        max_tokens: 150,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!resp.ok) return goal;
    const data = await resp.json();
    const clarified = data.choices?.[0]?.message?.content?.trim();
    if (clarified && clarified.length > 5) {
      console.log("Goal clarified:", clarified);
      return clarified;
    }
    return goal;
  } catch {
    console.log("Goal intent extraction skipped (timeout/error)");
    return goal;
  }
}

// ─── Original imports (serve already imported above) ─────────────────

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─── Enrichment Helpers ─────────────────────────────────────────────
// These are optional — if they fail or timeout, plan-steps still works.

/**
 * Fetch real-time web context from Perplexity to ground AI guidance.
 * Returns a short paragraph the AI can reference, or null on failure.
 */
async function fetchWebContext(
  goal: string,
  url: string,
  pageTitle: string
): Promise<string | null> {
  const apiKey = Deno.env.get("PERPLEXITY_API_KEY");
  if (!apiKey) {
    console.log("Perplexity enrichment skipped — no API key");
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000); // 5s max

    const searchQuery = `How to ${goal} on ${url || pageTitle || "this website"}`;
    console.log("Perplexity enrichment query:", searchQuery);

    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sonar",
        messages: [
          {
            role: "system",
            content:
              "You are a concise research assistant. Provide a brief factual summary (under 150 words) about how to accomplish the user's goal on the specified website. Focus on current UI layout, menu locations, and required steps. If you don't know, say so briefly.",
          },
          { role: "user", content: searchQuery },
        ],
        temperature: 0.1,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.error("Perplexity enrichment failed:", response.status);
      return null;
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || "";
    const citations = data.citations || [];

    if (!answer) return null;

    const citationNote =
      citations.length > 0
        ? `\n[Sources: ${citations.slice(0, 3).join(", ")}]`
        : "";

    console.log("Perplexity enrichment successful");
    return answer + citationNote;
  } catch (err) {
    // AbortError means timeout — that's fine, we just skip enrichment
    if (err instanceof Error && err.name === "AbortError") {
      console.log("Perplexity enrichment timed out — skipping");
    } else {
      console.error("Perplexity enrichment error:", err);
    }
    return null;
  }
}

/**
 * Fetch page content from Firecrawl when DOM elements are sparse.
 * Returns scraped markdown, or null on failure.
 * This is the "hybrid DOM + Vision" fallback from the ADR.
 */
async function fetchPageFallback(url: string): Promise<string | null> {
  const apiKey = Deno.env.get("FIRECRAWL_API_KEY");
  if (!apiKey) {
    console.log("Firecrawl fallback skipped — no API key");
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8s max

    console.log("Firecrawl fallback scraping:", url);

    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      console.error("Firecrawl fallback failed:", response.status);
      return null;
    }

    const data = await response.json();
    // Firecrawl v1 nests in data.data
    const markdown = data.data?.markdown || data.markdown || "";

    if (!markdown) return null;

    // Truncate to ~2000 chars to keep prompt size reasonable
    const truncated =
      markdown.length > 2000
        ? markdown.substring(0, 2000) + "\n...[truncated]"
        : markdown;

    console.log("Firecrawl fallback successful, length:", truncated.length);
    return truncated;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.log("Firecrawl fallback timed out — skipping");
    } else {
      console.error("Firecrawl fallback error:", err);
    }
    return null;
  }
}

// ─── Main Handler ───────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { mode = "navigate" } = body;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    let systemPrompt: string;
    let userPrompt: string;

    if (mode === "chat") {
      // ── Chat mode (unchanged) ──────────────────────────────────
      const { messages = [], systemPrompt: customSystem } = body;
      systemPrompt = customSystem || `You are Glass AI, a Universal Task Engine that guides users step-by-step through ANY task on the web.

CRITICAL BEHAVIOR:
- When a user describes a goal or task, respond with a structured step-by-step guidance plan.
- IMPORTANT: You are a browser extension overlay. You CANNOT navigate to other websites, open tabs, or perform actions on behalf of the user. You can ONLY provide visual guidance on the page the user is currently viewing.
- If the task requires going to a different website, tell the user to open that URL themselves — provide the URL as a step with actionType "navigate" so it renders as a clickable link.
- NEVER say "I am moving to..." or "I will navigate to..." — you cannot do that. Say "Open [url] in your browser" instead.
- Each step should be ONE specific action the user takes on the page.
- Keep steps atomic — one click, one field fill, one navigation per step.
- Be warm and encouraging in your short intro message, then let the steps do the talking.
- If the user is just chatting (greeting, asking about you, etc.), respond conversationally without steps.
- If the user is on a page where you can see interactive elements, reference those elements in your steps using "targetText" (the visible text of the element).
- When the user says "Continue guiding me" after a page change, analyze the NEW elements they describe and provide the NEXT steps from the current page state. Don't repeat completed steps.
- For menus/dropdowns: if a step involves clicking something that opens a submenu, the NEXT step should reference the submenu item to click. Don't skip over intermediate UI states.

You MUST always respond with valid JSON in this exact format:
{
  "response": "Brief, warm 1-2 sentence intro acknowledging their goal. Do NOT say you will navigate anywhere.",
  "steps": [
    {
      "description": "Open delta.com in your browser",
      "url": "https://www.delta.com",
      "actionType": "navigate"
    },
    {
      "description": "Click 'Sign Up' or 'Join SkyMiles' in the top right corner",
      "targetText": "Sign Up",
      "actionType": "click"
    },
    {
      "description": "Select 'Domain Management' from the dropdown",
      "targetText": "Domain Management",
      "actionType": "click"
    }
  ]
}

If the conversation is casual with no task, omit the "steps" field entirely.
Never dump all instructions as a text wall in "response" — that defeats the purpose. The steps array IS the guidance.`;
      const chatMessages = messages.map((m: any) => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content,
      }));
      userPrompt = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].content : body.goal || "";

      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-3-flash-preview",
            messages: [
              { role: "system", content: systemPrompt },
              ...chatMessages,
            ],
            temperature: 0.5,
          }),
        }
      );

      if (!response.ok) {
        const status = response.status;
        if (status === 429) {
          return new Response(
            JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
            { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        if (status === 402) {
          return new Response(
            JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
            { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const errorText = await response.text();
        console.error("AI gateway error:", status, errorText);
        throw new Error(`AI gateway error: ${status}`);
      }

      const aiResponse = await response.json();
      const content = aiResponse.choices?.[0]?.message?.content || "";

      let parsed;
      try {
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        const jsonStr = jsonMatch ? jsonMatch[1] : content;
        parsed = JSON.parse(jsonStr.trim());
      } catch {
        try {
          const rawJson = content.match(/\{[\s\S]*\}/);
          parsed = rawJson ? JSON.parse(rawJson[0]) : { response: content };
        } catch {
          parsed = { response: content };
        }
      }

      if (!parsed.response && typeof content === "string") {
        parsed.response = content;
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (mode === "watchdog") {
      // ── Watchdog mode (unchanged) ──────────────────────────────
      const { goal, stepsToValidate } = body;
      systemPrompt = `You are a safety and accuracy validator for an AI navigation assistant. Given a user's goal and proposed guidance steps, verify:
1. Do the steps logically achieve the goal?
2. Are any steps pointing to likely non-existent UI elements (hallucinated)?
3. Is the step ordering correct?
4. Are there any safety concerns (e.g., steps that could cause data loss, financial transactions, or privacy violations)?

Return valid JSON only:
{
  "valid": true/false,
  "issues": [
    { "stepNumber": 1, "concern": "brief description", "confidence": 50 }
  ]
}

If everything looks correct, return {"valid": true, "issues": []}.
Be fast and concise. Only flag genuine problems, not stylistic preferences.`;
      userPrompt = `Goal: "${goal}"\n\nProposed Steps:\n${stepsToValidate}\n\nValidate as JSON.`;

    } else if (mode === "parse") {
      // ── Parse mode: convert pasted text into structured steps ──
      const { customText, goal: parseGoal } = body;

      systemPrompt = `You are Glass AI, a step parser. The user has pasted raw text (instructions, a how-to guide, numbered steps, or freeform text). Your job is to convert this into a clean, structured list of actionable guidance steps.

RULES:
- Extract individual actions from the text
- Each step should be ONE atomic action (click, type, navigate, verify)
- Infer targetText when the text mentions UI elements by name
- Add confidence scores: 95 for explicit instructions, 70 for inferred ones
- If the text is very vague, do your best and note uncertainty
- Return valid JSON only

OUTPUT FORMAT:
{
  "steps": [
    {
      "instruction": "Clear text of what to do",
      "targetText": "visible text of the target element if mentioned",
      "confidence": 90,
      "expectedOutcome": "What should happen after this step"
    }
  ],
  "canAchieve": true,
  "message": "Brief summary of what these steps accomplish"
}`;

      userPrompt = `User's goal: "${parseGoal || "Follow these instructions"}"

Pasted text to convert into structured steps:
---
${customText}
---

Parse into structured guidance steps as JSON.`;

    } else if (mode === "coach") {
      // ── Coach mode — NOW ENRICHED with Perplexity + Intent Extraction ──
      const rawGoal = body.goal;
      const goal = await extractGoalIntent(rawGoal, LOVABLE_API_KEY);

      // Fetch real-time context from Perplexity (non-blocking, 5s timeout)
      const webContext = await fetchWebContext(goal, "", "");

      const enrichmentBlock = webContext
        ? `\n\nREAL-TIME WEB CONTEXT (from live search — use this to ground your advice):\n${webContext}`
        : "";

      systemPrompt = `You are Glass AI, a holistic life coach for the web. Given a user's goal, provide helpful step-by-step guidance that may include:
- Money-saving tips and better deals
- Time-saving shortcuts and tools
- Problem-solving strategies
- Consumer advocacy advice
- Productivity recommendations
${enrichmentBlock ? "\nYou have access to real-time web data below. Use it to make your guidance specific and current — reference actual prices, URLs, and steps." : ""}

Return valid JSON only:
{
  "steps": [{ "description": "...", "targetText": "", "targetRole": "" }],
  "canAchieve": true,
  "message": "summary"${webContext ? ',\n  "sources": ["url1", "url2"]' : ""}
}`;
      userPrompt = `User Goal: "${goal}"${enrichmentBlock}\n\nProvide guidance as JSON.`;

    } else {
      // ── Navigate mode — NOW ENRICHED with Perplexity + Firecrawl fallback ──
      const rawGoal = body.goal || body.domData?.goal;
      const goal = await extractGoalIntent(rawGoal, LOVABLE_API_KEY);
      const url = body.url || body.domData?.url || "";
      const title = body.title || body.domData?.title || "";
      const elements = body.elements || body.domData?.elements || [];
      const viewport = body.domData?.viewport || { width: 1920, height: 1080 };

      // ── Enrichment: run Perplexity + (optionally) Firecrawl in parallel ──
      const enrichmentPromises: Promise<any>[] = [
        fetchWebContext(goal, url, title),
      ];

      // If DOM elements are sparse (< 5), try Firecrawl as fallback
      const isSparseDOM = elements.length < 5;
      if (isSparseDOM && url) {
        console.log(`Sparse DOM detected (${elements.length} elements) — triggering Firecrawl fallback`);
        enrichmentPromises.push(fetchPageFallback(url));
      }

      const enrichmentResults = await Promise.allSettled(enrichmentPromises);

      const webContext =
        enrichmentResults[0].status === "fulfilled"
          ? enrichmentResults[0].value
          : null;

      const firecrawlContent =
        isSparseDOM && enrichmentResults[1]?.status === "fulfilled"
          ? enrichmentResults[1].value
          : null;

      // ── Build DOM summary ──
      const domSummary = elements
        .slice(0, 100)
        .map(
          (el: any, i: number) =>
            `[${i}] <${el.tag}> text="${el.text}" aria="${el.ariaLabel || ""}" role="${el.role || ""}" selector="${el.selector || el.cssSelector || ""}" placeholder="${el.placeholder || ""}" href="${el.href || ""}" id="${el.id || ""}" classes="${(el.classes || []).join(" ")}"`
        )
        .join("\n");

      // ── Build enrichment blocks for the prompt ──
      const webContextBlock = webContext
        ? `\n\nREAL-TIME WEB CONTEXT (from Perplexity search — use this to verify element names, menu locations, and correct flow):\n${webContext}`
        : "";

      const firecrawlBlock = firecrawlContent
        ? `\n\nPAGE CONTENT FALLBACK (scraped via Firecrawl because DOM elements were sparse — use this to understand the page structure):\n${firecrawlContent}`
        : "";

      systemPrompt = `You are Glass AI, an expert UI navigation assistant. Given a user's goal and a list of interactive DOM elements on the current page, generate a precise step-by-step plan to accomplish the goal.

RULES:
- Each step must target a specific element from the DOM list
- Use the exact selector provided for each element
- Be concise but clear in instructions
- If the goal cannot be accomplished with visible elements, say so
- Consider that actions may cause page navigation or modal popups
- Return valid JSON only, no markdown
${webContext ? "- You have REAL-TIME WEB CONTEXT below. Use it to verify your step sequence is correct and matches the actual current UI of this website. If the web context contradicts the DOM, prefer the DOM (it's what the user actually sees)." : ""}
${firecrawlContent ? "- The DOM had very few elements, so page content was scraped as a fallback. Use it to infer what interactive elements likely exist." : ""}

OUTPUT FORMAT (JSON only):
{
  "plan": {
    "goal": "the user's goal",
    "steps": [
      {
        "stepNumber": 1,
        "instruction": "Clear text telling user what to do",
        "targetSelector": "exact CSS selector from DOM list",
        "actionType": "click|type|select|scroll|wait",
        "typeValue": "text to type if actionType is 'type'",
        "expectedOutcome": "What should happen after this step",
        "confidence": 85
      }
    ],
    "feasible": true,
    "notes": "any important notes"
  },
  "steps": [{ "description": "...", "targetText": "...", "targetRole": "..." }],
  "canAchieve": true,
  "message": "summary"
}`;

      userPrompt = `Page: ${title} (${url})
Viewport: ${viewport.width}x${viewport.height}

User Goal: "${goal}"

Interactive Elements:
${domSummary || "(no elements detected)"}${webContextBlock}${firecrawlBlock}

Generate the guidance plan as JSON.`;
    }

    // ── Shared AI call for non-chat modes ──────────────────────────
    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.3,
        }),
      }
    );

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", status, errorText);
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || "";

    let parsed;
    try {
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : content;
      const rawParsed = JSON.parse(jsonStr.trim());

      // Normalize: ensure both `plan` and flat `steps`/`canAchieve` exist
      if (rawParsed.plan) {
        parsed = {
          plan: rawParsed.plan,
          steps: rawParsed.steps || rawParsed.plan.steps?.map((s: any) => ({
            description: s.instruction || s.description,
            targetText: s.targetSelector || "",
            targetRole: s.actionType || "",
          })),
          canAchieve: rawParsed.canAchieve ?? rawParsed.plan.feasible ?? true,
          message: rawParsed.message || rawParsed.plan.notes || "",
        };
      } else {
        parsed = rawParsed;
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", content);
      try {
        const rawJson = content.match(/\{[\s\S]*\}/);
        parsed = rawJson ? JSON.parse(rawJson[0]) : { steps: [], canAchieve: false, message: "Could not parse AI response" };
      } catch {
        parsed = { steps: [], canAchieve: false, message: "Could not parse AI response" };
      }
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("plan-steps error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
