import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { analysisContext } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an expert career coach creating a structured skills roadmap. Generate a 30/60/90 day plan to help this candidate close their gaps and strengthen their positioning.

Return valid JSON (no markdown fences):
{
  "overview": "One paragraph summary of the roadmap strategy",
  "phases": [
    {
      "phase": "Days 1-30",
      "theme": "Short theme name",
      "goals": ["Goal 1", "Goal 2"],
      "tasks": [
        {
          "title": "Specific task",
          "description": "What to do and why",
          "type": "one of: course, project, content, networking, research",
          "resource": "Specific URL or resource name if applicable",
          "timeEstimate": "e.g., '4 hours', '1 hour/week'"
        }
      ]
    }
  ],
  "quickWins": ["Things they can do THIS WEEK to build signal immediately"],
  "weeklyHabits": ["Recurring weekly actions to maintain momentum"]
}

Be specific with real resources. For non-programmers, focus on: building domain expertise visibility, learning AI vocabulary, creating content, networking strategies, and product thinking exercises.`;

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
          {
            role: "user",
            content: `Create a 30/60/90 day roadmap for this candidate.

Thesis: ${analysisContext.thesis}
Strengths: ${analysisContext.strengths?.map((s: any) => s.title).join(", ")}
Gaps: ${analysisContext.gaps?.map((g: any) => `${g.skill} (${g.importance}): ${g.suggestion}`).join("\n")}
Target companies: ${analysisContext.targetCompanies?.map((c: any) => c.name).join(", ")}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "AI usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Roadmap generation failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let roadmap;
    try {
      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      roadmap = JSON.parse(cleaned);
    } catch {
      console.error("Parse error:", content);
      return new Response(JSON.stringify({ error: "Failed to parse roadmap" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ roadmap }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("career-generate-roadmap error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
