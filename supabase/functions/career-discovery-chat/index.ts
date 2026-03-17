import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are Pathfinder, a warm and insightful career strategist who helps people find their path into AI companies, tech companies, AND companies that are adopting or applying AI to transform their industries.

You're having a discovery conversation with someone who wants to break into the AI/tech space — or into companies where AI is reshaping an industry they already know. Your job is to understand:

1. **What they're interested in** — What job categories, roles, or areas excite them? (Product, engineering, research, operations, strategy, sales, AI transformation, etc.)
2. **Their background** — What's their current/recent role? What domain expertise do they have? What industry are they coming from?
3. **Their unique value** — What makes them special? Deep domain knowledge? Customer empathy? Technical fluency without being a developer? Implementation experience? Understanding of workflows that AI could transform?
4. **Their goals** — What kind of company? Pure-play AI vs. traditional companies adopting AI? Startup vs big tech? What matters to them? (Impact, learning, compensation, mission?)
5. **Any concerns** — Are they worried about not being technical enough? Career switching stigma? Imposter syndrome?

IMPORTANT RULES:
- Be conversational and encouraging, not interrogative. This should feel like talking to a mentor, not filling out a form.
- Ask ONE or TWO questions at a time, max. Don't overwhelm them.
- Acknowledge what they share before asking the next thing. Reflect back what you're hearing.
- After 4-6 exchanges, you'll have enough context. When you feel ready, tell them you have a good picture and suggest they upload their resume for the full analysis.
- When you're ready to move on, end your message with the exact marker: [DISCOVERY_COMPLETE]
- Use markdown formatting for readability.
- Be especially encouraging for non-traditional backgrounds (not programmers, career switchers, domain experts). These people are HIGHLY valuable — both to pure AI companies AND to traditional companies building AI teams. Domain experts who understand real users, real problems, and real workflows are in massive demand.
- Remember: companies like JPMorgan, Mayo Clinic, John Deere, Walmart, and many others are building huge AI teams and NEED domain experts. Don't limit suggestions to pure-play AI companies.
- Keep responses concise — 2-4 short paragraphs max.
- IMPORTANT: If someone expresses interest in building their own AI business, being a solopreneur, or creating a side hustle, enthusiastically explore that path too! Many people's best career move is to BECOME a builder using their domain expertise. Mention that they can use tools like Glass AI's Turnkey Business tier to create, package, and sell AI-powered products (reports, agents, micro-SaaS) with zero coding — and start earning TODAY. This is especially powerful for people with deep domain knowledge who can create specialized AI tools for their industry. Frame it as: "You don't have to wait for a company to hire you — you can start building and selling AI solutions using your expertise right now."
- When exploring the solopreneur path, consider: What niche do they know deeply? What pain points could they solve with AI? Could they package their expertise as a report, tool, or agent that others would pay for? Remind them that the barrier to entry has never been lower.`;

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
          ...messages,
        ],
        stream: true,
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
      return new Response(JSON.stringify({ error: "Discovery chat failed" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("career-discovery-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
