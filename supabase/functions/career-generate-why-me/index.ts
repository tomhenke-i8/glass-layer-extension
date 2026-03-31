import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { analysisContext, targetCompany } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are an expert career strategist. Generate a compelling "Why Me" one-pager — a narrative pitch document that explains why a specific company should hire this candidate.

This is NOT a resume. It's a persuasive narrative document.

Write it in markdown with this structure:

# [Candidate's positioning statement] → [Company Name]

## The Problem You're Solving
One paragraph about what challenge this company faces that the candidate can help with.

## Why I'm Uniquely Qualified
2-3 paragraphs connecting their specific background to the company's needs.

## What I Bring on Day 1
Bullet list of 4-5 specific, immediate contributions.

## What I'll Build Toward
2-3 sentences about longer-term vision and growth.

## Let's Talk
A confident closing with a specific angle for starting a conversation.

Make it compelling, specific, and personal.`;

    const company = analysisContext.targetCompanies?.find((c: any) => c.name === targetCompany);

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
            content: `Generate a "Why Me" one-pager for ${targetCompany}.

Candidate thesis: ${analysisContext.thesis}
Strengths: ${analysisContext.strengths?.map((s: any) => `${s.title}: ${s.description}`).join("\n")}
Key signal for this company: ${company?.keySignal || "Domain expertise"}
Why they match: ${company?.why || "Strong domain knowledge"}
Target roles: ${company?.roles?.join(", ") || "Product, Implementation, Domain Expert"}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "AI usage limit reached." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Generation failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    return new Response(JSON.stringify({ content }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("career-generate-why-me error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
