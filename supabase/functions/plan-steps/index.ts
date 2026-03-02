import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { url, title, goal, elements } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const elementsDescription = (elements || []).slice(0, 50).map((el: any, i: number) =>
      `[${i}] <${el.tag}> text="${el.text}" aria-label="${el.ariaLabel || ''}" role="${el.role || ''}" id="${el.id || ''}" classes="${(el.classes || []).join(' ')}"`
    ).join('\n');

    const systemPrompt = `You are UniCoach, an AI web navigation assistant. Given a user's goal and a list of interactive elements on a webpage, produce a concise ordered list of steps to achieve the goal.

Each step must reference ONE element by its text content, role, or aria-label so the extension can highlight it.

Rules:
- Keep steps minimal (1-5 steps max)
- Reference elements by their visible text or aria-label
- If the goal can't be achieved with visible elements, say so
- Return valid JSON only`;

    const userPrompt = `Page: ${title} (${url})

User's goal: "${goal}"

Available interactive elements:
${elementsDescription}

Return JSON: { "steps": [{ "description": "...", "targetText": "...", "targetRole": "..." }], "canAchieve": true/false, "message": "..." }`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Extract JSON from response
    let parsed;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { steps: [], canAchieve: false, message: "Could not parse response" };
    } catch {
      parsed = { steps: [], canAchieve: false, message: "Could not parse AI response" };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("plan-steps error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
