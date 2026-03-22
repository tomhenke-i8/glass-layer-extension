import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const STRATEGY_CONTEXT = `
=== GLASS AI — STRATEGIC CONTEXT FOR REPLY GENERATION ===

WHAT WE ARE:
Glass AI is a transparent intelligence layer that sits on top of every website, portal, and desktop app — without modifying any of them. It meets people where they already are and makes complex interfaces usable through AI-guided navigation, contextual memory, and progressive automation.

THREE SURFACES: Browser Extension (Chrome overlay on any site), Desktop App (Tauri — system tray, global hotkeys, screen awareness), Glass Native (single script tag embeds guided tours into third-party sites).

CORE CAPABILITIES:
1. Guided Navigation — Tell Glass what you want ("change my 401k contributions") and it reads the page, builds a step-by-step plan, highlights elements, and walks you through it.
2. Passive Second Brain — Silently captures your digital footprint into a searchable knowledge base. Daily AI synthesis surfaces patterns.
3. Contextual Memory & Auto-Fill — Remembers form values and workflows across sites with behavioral memory tiers (sensitive data expires fast, useful patterns persist).
4. Proactive Intent Detection — Recognizes what you're about to do based on page structure and offers guidance before you ask.
5. AI Coaching & Voice — Conversational coaching with ElevenLabs voice for complex decisions.
6. Daily Intelligence Reports — Multi-agent analysis of your activity with actionable insights.
7. Embeddable Guided Tours (Glass Native) — Enterprise onboarding/support via single script tag.

KEY DIFFERENTIATORS:
- Zero-Integration Architecture: No API access needed. Works by reading what's on screen, like a human does. Deploys against any website immediately including legacy government portals and 1990s carrier systems.
- The Autonomy Dial (Trust-First Moat): Phase 1 (Now): Companion — human drives, Glass advises. Phase 2: Co-Pilot — Glass executes routine steps with approval. Phase 3: Autopilot — full autonomous execution of trusted workflows. This builds behavioral data proving safety that cold-start competitors can't replicate.
- Memory as Moat (Open Brain): Every interaction builds a personal knowledge graph. Switching costs grow with every day of use.
- Trojan Horse Distribution: Glass Native embeds into client websites as "guided tours" — users experience Glass AI without knowing it.
- Ecosystem Multiplier: Glass AI feeds data into PortalHub, Virtual Team Builder, 5500 Insights, and SiteElev8.

IP MOAT: 148 patent claims filed (Application 64/005,768 + CIP). Covers: earned-trust autonomy escalation, consent-gated agent workflows, agent marketplace with trust-scored discovery, cross-surface behavioral memory, workflow remixing with attribution chains, self-warming mesh networks, "Ego-Safe" AI deference pattern, multi-model consensus fact-checking, and cryptographic IP provenance.

REVENUE ARCHITECTURE (6 engines):
1. SaaS Subscriptions (Starter $19/mo, Pro $49/mo, Agency $149/mo)
2. 75/25 Revenue Flywheel (creators sell AI-generated reports, we take 25%)
3. Agent Marketplace (creators publish workflows, trust-scored discovery)
4. One-Click Agency ($79/mo — domain provisioning, email warming, outreach automation)
5. Vertical Expert-in-a-Box kits
6. Creative AI Studio (storyboards, video, social content)

MARKET: 250M+ knowledge workers with complex web interfaces. 400K+ insurance brokers manually navigating carrier portals. Every SaaS company paying for onboarding/support. 100M+ Americans on frustrating government portals.

POSITIONING: Glass AI is not a chatbot, not a browser extension, not an automation tool. It's a universal capability layer — infrastructure between every person and every website they use. "The web wasn't built for humans, and nobody is going to rebuild it. Glass AI just makes the web that exists navigable by anyone."

FOUNDER: Tom Henke — built and sold $3B+ in technology solutions. Contact: tom@glassai.dev
=== END STRATEGIC CONTEXT ===
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") || "";
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id || null;

    const { post_text, platform = "x", tone = "founder-with-receipts", custom_context, context_name, user_intent } = await req.json();

    if (!post_text?.trim()) {
      return new Response(JSON.stringify({ error: "post_text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Also pull user's social knowledge base if authenticated
    let userKb = "";
    if (userId) {
      const { data } = await supabase
        .from("social_knowledge_base")
        .select("title, content, entry_type")
        .eq("user_id", userId)
        .limit(5);
      if (data?.length) {
        userKb = `\n\nUSER'S ADDITIONAL CONTEXT:\n${data.map((e: any) => `[${e.entry_type}] ${e.title}: ${e.content}`).join("\n")}`;
      }
    }

    const toneGuides: Record<string, string> = {
      "insightful-contributor": "Sound like a thoughtful practitioner sharing hard-won insight. No self-promotion — just genuine expertise that makes people want to learn more.",
      "founder-with-receipts": "Speak as someone actively building in this space. Reference specific capabilities (not buzzwords) that demonstrate you've solved real problems. Confident but not braggy.",
      "casual-engagement": "Keep it conversational and relatable. React authentically to the post. Brief, warm, human.",
    };

    const platformLimits: Record<string, string> = {
      x: "MAX 280 characters. Punchy. No hashtags unless truly strategic.",
      linkedin: "1-3 short paragraphs. Professional but human. Hook first line.",
      youtube: "Conversational comment. Reference the video topic.",
      other: "Professional, approachable, concise.",
    };

    // Build the context block — use custom context if provided, otherwise built-in
    let contextBlock = STRATEGY_CONTEXT;
    if (custom_context?.trim()) {
      contextBlock = `=== USER-PROVIDED STRATEGY CONTEXT${context_name ? ` (${context_name})` : ""} ===\n${custom_context}\n=== END USER CONTEXT ===\n\nAlso consider the built-in context:\n${STRATEGY_CONTEXT}`;
    }

    const systemPrompt = `You are a strategic reply assistant for Glass AI's founder. Your job is to analyze a social media post, determine how relevant it is to Glass AI's mission and capabilities, and generate contextualized replies that naturally weave in what Glass AI is building.

${contextBlock}
${userKb}

INSTRUCTIONS:
1. First, assess the post's relevance to Glass AI on a scale of 1-10 with a brief explanation.
2. Then generate exactly 3 reply options in different tones.
3. Each reply must:
   - Respond specifically to what the original post says (not generic)
   - Naturally connect to Glass AI's capabilities ONLY where relevant (don't force it)
   - Sound like a real human founder, not a marketing bot
   - Never start with "Great post!" or similar
   - Include "DMs open" only in the founder-with-receipts tone
    - Reference specific Glass AI capabilities (e.g., "earned-trust autonomy", "zero-integration architecture") only when they genuinely relate to the post's topic
${user_intent ? `\nUSER'S COMMUNICATION INTENT:\nThe user wants their replies to specifically: ${user_intent}\nWeight this intent heavily when crafting replies — it should guide the angle and messaging.\n` : ""}
PLATFORM: ${platform}
PLATFORM LIMITS: ${platformLimits[platform] || platformLimits.other}

OUTPUT FORMAT (strict JSON):
{
  "relevance_score": <1-10>,
  "relevance_reason": "<1-2 sentence explanation of how this relates to Glass AI>",
  "replies": [
    {
      "tone": "insightful-contributor",
      "text": "<the reply>",
      "strategy_note": "<why this angle works>"
    },
    {
      "tone": "founder-with-receipts",
      "text": "<the reply>",
      "strategy_note": "<why this angle works>"
    },
    {
      "tone": "casual-engagement",
      "text": "<the reply>",
      "strategy_note": "<why this angle works>"
    }
  ]
}`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Analyze this ${platform} post and generate strategic replies:\n\n"${post_text}"` },
        ],
        temperature: 0.8,
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      const errText = await aiResponse.text();
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in workspace settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error [${status}]: ${errText}`);
    }

    const aiData = await aiResponse.json();
    let content = aiData.choices?.[0]?.message?.content?.trim() || "";

    // Strip markdown code fences if present
    if (content.startsWith("```")) {
      content = content.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    let result;
    try {
      result = JSON.parse(content);
    } catch {
      // JSON parsing failed — don't fabricate a score
      result = {
        relevance_score: null,
        relevance_reason: "Could not parse structured response — please paste the actual post text instead of a URL.",
        parse_failed: true,
        replies: [{ tone: "general", text: content, strategy_note: "Raw AI response (structured parsing failed)" }],
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("strategic-reply error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
