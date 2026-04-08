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
    const { context, date } = await req.json();
    if (!context) {
      return new Response(
        JSON.stringify({ error: "Missing 'context' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are the Glass Mind Daily Brief generator — a Chief of Staff producing a morning briefing for a solo founder.

Given the founder's recent notes, backlog items, and processed content, generate a concise daily brief.

FORMAT (use this exact structure):
---
# Daily Brief — ${date || "Today"}

## 🔥 Top Priorities
(3-5 most urgent/important items from the backlog, with one-line context)

## 📝 Recent Activity
(Summary of what was processed/added recently — last 2-3 days)

## 💡 Connections & Insights  
(Any patterns, related ideas, or opportunities you notice across notes)

## ⏰ Open Loops
(Items tagged as "come back to", someday, or stalled — gentle nudges)

## 🎯 Suggested Focus
(One sentence: "Today, focus on X because Y")
---

RULES:
- Be specific — reference actual note titles and task names
- Keep it scannable — bullet points, not paragraphs
- Prioritize by urgency and recency
- If there's not enough data for a section, say "Nothing notable" rather than making things up`;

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
            {
              role: "user",
              content: `Generate my daily brief based on this context:\n\n${context}`,
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error(`AI gateway returned ${response.status}`);
    }

    const data = await response.json();
    const brief = data.choices?.[0]?.message?.content || "Unable to generate brief.";

    return new Response(JSON.stringify({ brief, date }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("daily-brief error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
