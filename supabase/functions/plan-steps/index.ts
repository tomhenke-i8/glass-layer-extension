import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
      // Conversational chat mode — always produce actionable step-by-step guidance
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
      // Build messages array for chat
      const chatMessages = messages.map((m: any) => ({
        role: m.role === "user" ? "user" : "assistant",
        content: m.content,
      }));
      userPrompt = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1].content : body.goal || "";
      
      // For chat mode, we pass the full conversation history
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

      // Try to parse as JSON, otherwise return as plain response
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

      // Ensure response field exists
      if (!parsed.response && typeof content === "string") {
        parsed.response = content;
      }

      return new Response(JSON.stringify(parsed), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else if (mode === "watchdog") {
      // Light watchdog validation — fast single-pass verification of guidance steps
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
    } else if (mode === "coach") {
      // Life-coach mode — broader guidance without DOM context
      const { goal } = body;
      systemPrompt = `You are Glass AI, a holistic life coach for the web. Given a user's goal, provide helpful step-by-step guidance that may include:
- Money-saving tips and better deals
- Time-saving shortcuts and tools
- Problem-solving strategies
- Consumer advocacy advice
- Productivity recommendations

Return valid JSON only:
{
  "steps": [{ "description": "...", "targetText": "", "targetRole": "" }],
  "canAchieve": true,
  "message": "summary"
}`;
      userPrompt = `User Goal: "${goal}"\n\nProvide guidance as JSON.`;
    } else {
      // Navigate mode — precise DOM-based step planning
      // Support both old format (url/title/goal/elements) and new format (goal/domData)
      const goal = body.goal || body.domData?.goal;
      const url = body.url || body.domData?.url || "";
      const title = body.title || body.domData?.title || "";
      const elements = body.elements || body.domData?.elements || [];
      const viewport = body.domData?.viewport || { width: 1920, height: 1080 };

      const domSummary = elements
        .slice(0, 100)
        .map(
          (el: any, i: number) =>
            `[${i}] <${el.tag}> text="${el.text}" aria="${el.ariaLabel || el.ariaLabel || ""}" role="${el.role || ""}" selector="${el.selector || el.cssSelector || ""}" placeholder="${el.placeholder || ""}" href="${el.href || ""}" id="${el.id || ""}" classes="${(el.classes || []).join(" ")}"`
        )
        .join("\n");

      systemPrompt = `You are Glass AI, an expert UI navigation assistant. Given a user's goal and a list of interactive DOM elements on the current page, generate a precise step-by-step plan to accomplish the goal.

RULES:
- Each step must target a specific element from the DOM list
- Use the exact selector provided for each element
- Be concise but clear in instructions
- If the goal cannot be accomplished with visible elements, say so
- Consider that actions may cause page navigation or modal popups
- Return valid JSON only, no markdown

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
${domSummary}

Generate the guidance plan as JSON.`;
    }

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
      
      // Normalize: ensure both `plan` and flat `steps`/`canAchieve` exist for backward compat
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
      // Try extracting raw JSON object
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
