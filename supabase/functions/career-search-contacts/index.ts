import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { companyName, roles, candidateProfile } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an expert networking strategist for job seekers. Given a target company and candidate profile, generate a comprehensive outreach plan.

Return valid JSON with this structure (no markdown fences):
{
  "company": "Company name",
  "outreachPlan": {
    "targetRoles": ["Role titles to look for on LinkedIn"],
    "targetDepartments": ["Engineering", "Research", etc.],
    "keyPeople": [
      {
        "roleTitle": "e.g. Head of AI Infrastructure",
        "whyReachOut": "Why this person is strategically valuable to connect with",
        "connectionAngle": "What to mention from the candidate's background that would resonate"
      }
    ],
    "linkedInSearchQueries": ["Exact search queries to use on LinkedIn"],
    "draftMessage": "A personalized cold outreach message (150 words max)",
    "warmIntroStrategy": "How to find mutual connections or warm intros",
    "timingTip": "Best time/approach to reach out"
  }
}`;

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
            content: `Generate an outreach plan for this candidate to connect with people at ${companyName}.

Target roles: ${roles.join(", ")}

Candidate profile:
- Thesis: ${candidateProfile.thesis}
- Key strengths: ${candidateProfile.strengths.map((s: any) => s.title).join(", ")}
- Key signal for this company: ${candidateProfile.keySignal || "General experience"}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "AI usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Search failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let plan;
    try {
      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      plan = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse:", content);
      return new Response(JSON.stringify({ error: "Failed to parse outreach plan", raw: content }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ plan }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("career-search-contacts error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
