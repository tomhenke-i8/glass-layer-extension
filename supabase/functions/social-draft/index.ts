import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Try auth — allow unauthenticated extension calls to still draft (no KB context)
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id || null;

    const { platform, source_url, source_text, user_angle } = await req.json();

    // Fetch user's knowledge base for context (only if authenticated)
    let kbEntries: any[] = [];
    if (userId) {
      const { data } = await supabase
        .from("social_knowledge_base")
        .select("title, content, entry_type")
        .eq("user_id", userId)
        .limit(10);
      kbEntries = data || [];
    }

    const kbContext = kbEntries && kbEntries.length > 0
      ? `\n\n--- USER'S CONTEXT ---\n${kbEntries.map((e: any) => `[${e.entry_type}] ${e.title}:\n${e.content}`).join("\n\n")}\n--- END CONTEXT ---`
      : "";

    const platformGuide: Record<string, string> = {
      x: "Keep it under 280 characters. Punchy, conversational, no hashtags unless strategic.",
      linkedin: "Professional but human. Can be longer (1-3 paragraphs). Add a hook at the start.",
      youtube: "Conversational comment style. Reference the video topic specifically.",
      facebook: "Casual, relatable. Can include a call-to-action.",
      reddit: "Match the subreddit tone. Be helpful, not promotional. Add genuine value first.",
      threads: "Similar to X but can be slightly longer. Conversational.",
      bluesky: "Under 300 chars. Genuine, community-oriented tone.",
      other: "Professional but approachable.",
    };

    const systemPrompt = `You are a social media response strategist. Draft a response to a social media post.

PLATFORM: ${platform}
PLATFORM GUIDELINES: ${platformGuide[platform] || platformGuide.other}

RULES:
- Write ONLY the response text — no explanations, no "Here's a draft:", no quotation marks wrapping the response
- Sound like a real person, not a bot or marketer
- If the user provided an angle, weave it in naturally — don't be heavy-handed
- If context is provided (notes, bio, product info, book reviews, etc.), reference it subtly and only where relevant
- Never start with "Great post!" or similar generic openers
- Be specific to what the original post actually says
${kbContext}`;

    const userMessage = `ORIGINAL POST${source_url ? ` (${source_url})` : ""}:
${source_text || "(URL provided, draft a general engagement response)"}

${user_angle ? `MY ANGLE: ${user_angle}` : "Draft a natural, engaging response."}`;

    // Use Lovable AI gateway
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 1000,
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI call failed [${aiResponse.status}]: ${errText}`);
    }

    const aiData = await aiResponse.json();
    const draft = aiData.choices?.[0]?.message?.content?.trim() || "";

    return new Response(JSON.stringify({ draft }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("social-draft error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
