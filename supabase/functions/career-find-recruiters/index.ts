import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { analysisContext } = await req.json();
    if (!analysisContext) throw new Error("Missing analysis context");

    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const industries = analysisContext.targetCompanies?.map((c: any) => c.name).join(", ") || "technology";
    const thesis = analysisContext.thesis || "";
    const strengths = analysisContext.strengths?.map((s: any) => s.title).join(", ") || "";

    let recruiters: any[] = [];
    let source = "ai";

    // Try Perplexity first for real recruiter data
    if (PERPLEXITY_API_KEY) {
      try {
        const searchQuery = `Find specialized recruiters and recruiting firms that place candidates transitioning from healthcare/clinical backgrounds into AI, technology, and digital health roles. Focus on recruiters who value non-traditional backgrounds and career changers. Include firm name, specialization, and contact/website info. Relevant industries: ${industries}. Candidate strengths: ${strengths}.`;

        const perplexityResp = await fetch("https://api.perplexity.ai/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "sonar",
            messages: [
              {
                role: "system",
                content: `You are a recruiter research assistant. Return a JSON array of recruiter objects with this exact schema:
{
  "recruiters": [
    {
      "name": "Recruiter/Firm Name",
      "firm": "Firm name if individual recruiter",
      "specialization": "What they focus on",
      "whyRelevant": "Why this recruiter is good for this specific career transition",
      "website": "URL if available",
      "linkedInSearch": "LinkedIn search query to find them",
      "reachOutTip": "Specific tip for approaching this recruiter"
    }
  ]
}
Return 8-12 results. Focus on quality and relevance to the candidate's specific transition.`,
              },
              { role: "user", content: searchQuery },
            ],
            temperature: 0.3,
          }),
        });

        if (perplexityResp.ok) {
          const data = await perplexityResp.json();
          const content = data.choices?.[0]?.message?.content || "";
          
          // Extract JSON from response
          const jsonMatch = content.match(/\{[\s\S]*"recruiters"[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (parsed.recruiters?.length > 0) {
              recruiters = parsed.recruiters;
              source = "perplexity";
            }
          }
        }
      } catch (e) {
        console.log("Perplexity search failed, falling back to AI:", e);
      }
    }

    // Fallback to Lovable AI for generated suggestions
    if (recruiters.length === 0) {
      const aiResp = await fetch("https://ai.lovable.dev/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are a career transition recruiter expert. Based on the candidate's profile, suggest types of recruiters and specific well-known firms they should target. Return a JSON object with this schema:
{
  "recruiters": [
    {
      "name": "Firm or Recruiter Type",
      "firm": "Parent firm if applicable",
      "specialization": "What they focus on",
      "whyRelevant": "Why they're right for this career transition",
      "website": "URL if known, or empty string",
      "linkedInSearch": "LinkedIn search query to find relevant recruiters",
      "reachOutTip": "How to approach them effectively"
    }
  ]
}
Include a mix of: specialized boutique firms, large agencies with relevant divisions, independent recruiters who focus on career changers, and internal talent teams at target companies. Return 8-12 results.`,
            },
            {
              role: "user",
              content: `Candidate thesis: ${thesis}\nStrengths: ${strengths}\nTarget companies: ${industries}\nFind recruiters who specialize in placing people with this background into these types of companies.`,
            },
          ],
          max_tokens: 3000,
          temperature: 0.4,
        }),
      });

      if (!aiResp.ok) throw new Error("AI generation failed");
      const aiData = await aiResp.json();
      const aiContent = aiData.choices?.[0]?.message?.content || "";
      const jsonMatch = aiContent.match(/\{[\s\S]*"recruiters"[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        recruiters = parsed.recruiters || [];
      }
    }

    return new Response(JSON.stringify({ recruiters, source }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
