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
    const { query, context, options } = await req.json();

    if (!query) {
      return new Response(
        JSON.stringify({ success: false, error: "Query is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    if (!PERPLEXITY_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "Perplexity connector not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build a contextual system prompt that grounds the search in the user's current task
    const systemPrompt = `You are a real-time research assistant for Glass AI, a browser extension that guides users through web tasks. 
The user is currently browsing and needs information to complete their goal.
${context?.url ? `They are on: ${context.url}` : ""}
${context?.pageTitle ? `Page title: ${context.pageTitle}` : ""}
${context?.goal ? `Their goal: ${context.goal}` : ""}

Provide concise, actionable information. Focus on:
- Direct answers with specific steps when applicable
- Current pricing, availability, or status when relevant
- Warnings about scams, hidden fees, or better alternatives
Keep responses under 300 words unless the user needs detailed comparison.`;

    console.log("Contextual search query:", query);

    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: options?.model || "sonar",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: query },
        ],
        temperature: options?.temperature ?? 0.2,
        search_recency_filter: options?.recency || undefined,
        search_domain_filter: options?.domains || undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ success: false, error: `Perplexity error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content || "";
    const citations = data.citations || [];

    console.log("Contextual search successful, citations:", citations.length);

    return new Response(
      JSON.stringify({
        success: true,
        answer,
        citations,
        model: data.model,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("contextual-search error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
