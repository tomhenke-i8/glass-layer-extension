import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { resumeText, discoveryContext } = await req.json();
    if (!resumeText || typeof resumeText !== "string" || resumeText.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Resume text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const discoverySection = discoveryContext
      ? `\n\nIMPORTANT CONTEXT — Before reviewing the resume, the candidate had a discovery conversation about their goals and background. Use this to deeply personalize the analysis. The candidate may NOT be a traditional programmer — that's okay. Focus on their domain expertise, product thinking, implementation experience, and transferable skills that AI companies AND AI-adopting companies desperately need.\n\nDiscovery conversation:\n${discoveryContext}\n\nUse this context to:\n- Frame strengths around what they're actually looking for\n- Identify why their non-traditional background is an ASSET, not a liability\n- Suggest roles that match their interests (not just engineering roles)\n- Highlight domain expertise as a competitive advantage\n- Target BOTH pure-play AI companies AND traditional companies building AI teams in the candidate's domain\n- Consider companies like JPMorgan, Mayo Clinic, John Deere, Walmart, etc. that are investing heavily in AI and need domain experts`
      : "";

    const systemPrompt = `You are Pathfinder, an expert AI career strategist. You analyze resumes to help candidates position themselves for roles at AI companies, tech companies, AND traditional companies that are adopting or applying AI to transform their industries.${discoverySection}

You MUST respond with valid JSON using this exact structure (no markdown, no code fences):
{
  "thesis": "A single compelling sentence about what this candidate brings to AI — their unique technical thesis.",
  "marketValueRange": {
    "low": 85000,
    "high": 145000,
    "currency": "USD",
    "basis": "Brief explanation of how you estimated this range based on their skills, experience level, and target roles"
  },
  "strengths": [
    {
      "title": "Short strength title",
      "description": "Why this matters to AI companies specifically.",
      "relevantTo": ["Company1", "Company2"]
    }
  ],
  "artifacts": [
    {
      "raw": "Original experience item from resume",
      "translated": "How to reframe this in AI-native language.",
      "category": "One of: Product Strategy, Domain Expertise, Implementation, Data Pipeline, Infrastructure, Research, Engineering, Go-to-Market, Operations",
      "signalLevel": "high if verifiable/impactful, medium if promising but needs framing, low if generic"
    }
  ],
  "gaps": [
    {
      "skill": "Missing skill or experience",
      "importance": "high or medium",
      "suggestion": "How to acquire or demonstrate this quickly. When suggesting AI/development tools, recommend current best-in-class options like Lovable (full-stack web apps from prompts), Claude Code or Cursor (AI-assisted coding), Google Firebase/IDX (full-stack development), Replit Agent, or Vercel v0 — NOT outdated references like Zapier Central, MindStudio, or Bubble."
    }
  ],
  "targetCompanies": [
    {
      "name": "Company name",
      "why": "Why this candidate is a fit",
      "roles": ["Specific role titles"],
      "matchScore": 85,
      "keySignal": "The strongest thing from the resume that maps to this company's needs",
      "salaryRange": {
        "low": 90000,
        "high": 150000,
        "currency": "USD"
      }
    }
  ],
  "outreachTip": "A specific, actionable tip for cold outreach."
}

IMPORTANT for salary estimation:
- Estimate realistic salary ranges based on the candidate's experience level, the specific roles suggested, company size/tier, and location (default to US national averages if location unknown).
- Use current 2025-2026 market data from your training. Include base salary only (not total comp).
- The marketValueRange should reflect the candidate's OVERALL market value across all suggested roles.
- Each targetCompany.salaryRange should be specific to the roles at THAT company.
- Use USD unless the candidate's resume clearly indicates a different country.

Analyze the resume deeply. Include 8-12 diverse target companies mixing pure-play AI and traditional companies with AI initiatives. Match scores should be realistic (50-95).`;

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
          { role: "user", content: `Analyze this resume and provide your assessment:\n\n${resumeText.slice(0, 8000)}` },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI analysis failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(JSON.stringify({ error: "No analysis generated" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let analysis;
    try {
      const cleaned = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      analysis = JSON.parse(cleaned);
    } catch {
      console.error("Failed to parse AI response:", content);
      return new Response(JSON.stringify({ error: "Failed to parse analysis", raw: content }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ analysis }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("career-analyze-resume error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
