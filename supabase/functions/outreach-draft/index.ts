import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * outreach-draft — Multi-channel outreach intelligence
 * 
 * Actions:
 *   "pick_channel"  — Analyze target, recommend best outreach channel
 *   "generate_drafts" — Create personalized drafts for all viable channels
 *   "send" — Execute approved outreach via selected channel (requires consent)
 */

const CHANNEL_DEFINITIONS = {
  x_dm: {
    label: "X (Twitter) DM",
    icon: "twitter",
    maxLength: 10000,
    bestFor: "Creators, tech influencers, startup founders with active X presence",
    requirements: "Target must have open DMs or follow you back",
  },
  linkedin_message: {
    label: "LinkedIn Message",
    icon: "linkedin",
    maxLength: 1900,
    bestFor: "B2B professionals, executives, enterprise contacts",
    requirements: "Must be connected or use InMail (premium)",
  },
  youtube_email: {
    label: "YouTube Business Email",
    icon: "youtube",
    maxLength: null,
    bestFor: "YouTubers, content creators with business inquiry email in About page",
    requirements: "Creator must have business email listed on channel",
  },
  contact_form: {
    label: "Website Contact Form",
    icon: "globe",
    maxLength: null,
    bestFor: "Companies, SaaS products, agencies — when no direct contact is available",
    requirements: "Target website must have a public contact/support form",
  },
  direct_email: {
    label: "Direct Email",
    icon: "mail",
    maxLength: null,
    bestFor: "Known email addresses from research, LinkedIn profiles, or public data",
    requirements: "Must have verified email address",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    switch (action) {
      case "pick_channel":
        return await handlePickChannel(body, user.id);
      case "generate_drafts":
        return await handleGenerateDrafts(body, user.id);
      case "get_channels":
        return new Response(JSON.stringify({ channels: CHANNEL_DEFINITIONS }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      default:
        return new Response(JSON.stringify({ error: "Invalid action. Use: pick_channel, generate_drafts, get_channels" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (e) {
    console.error("outreach-draft error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handlePickChannel(body: any, userId: string) {
  const { target_name, target_context, outreach_goal } = body;
  if (!target_name) {
    return new Response(JSON.stringify({ error: "target_name is required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return new Response(JSON.stringify({ error: "AI service not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const channelSummary = Object.entries(CHANNEL_DEFINITIONS)
    .map(([id, ch]) => `- ${id}: ${ch.label} — Best for: ${ch.bestFor}. Requires: ${ch.requirements}`)
    .join("\n");

  const systemPrompt = `You are an outreach strategist for Glass AI. Analyze the target and recommend the best outreach channel.

AVAILABLE CHANNELS:
${channelSummary}

DECISION FACTORS:
1. Where is the target most active and responsive?
2. What channel gives the highest reply probability?
3. Is the outreach goal better suited to casual (DM) or formal (email)?
4. For influencers/creators: X DMs and YouTube business email are usually best
5. For B2B: LinkedIn or direct email are usually best
6. For companies with no personal contact: website contact form is the fallback
7. Consider: some targets' "support" or "general" email may actually be the best entry point

Return a JSON object with your recommendation.`;

  const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Target: ${target_name}\nContext: ${target_context || "No additional context"}\nGoal: ${outreach_goal || "Partnership / product demo"}` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "recommend_channel",
          description: "Return the channel recommendation",
          parameters: {
            type: "object",
            properties: {
              recommended_channel: { type: "string", enum: ["x_dm", "linkedin_message", "youtube_email", "contact_form", "direct_email"] },
              reasoning: { type: "string" },
              fallback_channel: { type: "string", enum: ["x_dm", "linkedin_message", "youtube_email", "contact_form", "direct_email"] },
              all_channels: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    channel: { type: "string" },
                    viability: { type: "string", enum: ["high", "medium", "low", "not_viable"] },
                    notes: { type: "string" },
                  },
                  required: ["channel", "viability"],
                },
              },
              target_signals: { type: "array", items: { type: "string" } },
            },
            required: ["recommended_channel", "reasoning", "all_channels"],
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "recommend_channel" } },
    }),
  });

  if (!aiResponse.ok) {
    const errText = await aiResponse.text();
    console.error("AI channel picker failed:", aiResponse.status, errText);
    if (aiResponse.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiResponse.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: "Channel analysis failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const aiData = await aiResponse.json();
  const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
  let recommendation;
  try {
    recommendation = JSON.parse(toolCall.function.arguments);
  } catch {
    recommendation = {
      recommended_channel: "direct_email",
      reasoning: "Defaulting to email — AI response parsing failed",
      all_channels: [{ channel: "direct_email", viability: "medium" }],
    };
  }

  // Enrich with channel metadata
  const enriched = {
    ...recommendation,
    channel_details: CHANNEL_DEFINITIONS[recommendation.recommended_channel as keyof typeof CHANNEL_DEFINITIONS],
    target_name,
  };

  return new Response(JSON.stringify(enriched), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function handleGenerateDrafts(body: any, userId: string) {
  const { target_name, target_context, outreach_goal, channels, sender_name, sender_context, audit_slug } = body;
  if (!target_name) {
    return new Response(JSON.stringify({ error: "target_name is required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return new Response(JSON.stringify({ error: "AI service not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const viableChannels = channels || ["x_dm", "youtube_email", "direct_email"];
  const auditLink = audit_slug ? `https://glassai.dev/audit/${audit_slug}` : null;

  const systemPrompt = `You are a world-class outreach copywriter for Glass AI. Generate personalized outreach drafts for each requested channel.

SENDER: ${sender_name || "Tom Henke"} — ${sender_context || "Founder of Glass AI, an AI companion that helps people work smarter across any app"}

TARGET: ${target_name}
CONTEXT: ${target_context || "No additional context"}
GOAL: ${outreach_goal || "Introduce Glass AI, share a personalized audit report, explore partnership"}
${auditLink ? `AUDIT REPORT LINK: ${auditLink}` : ""}

CHANNEL-SPECIFIC RULES:
- x_dm: Casual, concise, personal. No formal greeting. Lead with value. Under 280 chars for first message ideally.
- linkedin_message: Professional but warm. Include connection request note if not connected. Mention shared interests.
- youtube_email: Formal but friendly. Reference specific videos. Include audit link. Subject line is critical.
- contact_form: Brief, clear value prop. Mention you're reaching out because you noticed an opportunity.
- direct_email: Professional, personalized. Include audit link if available. Clear CTA.

For EACH channel, include a follow-up message (sent 3-5 days later if no response).
Make each draft feel like a human wrote it — not a template. Reference specific things about the target.`;

  const channelProperties: Record<string, any> = {};
  for (const ch of viableChannels) {
    if (ch === "x_dm") {
      channelProperties.x_dm = {
        type: "object",
        properties: {
          message: { type: "string", description: "Initial DM (keep concise)" },
          follow_up: { type: "string", description: "Follow-up DM if no response" },
          char_count: { type: "number" },
        },
        required: ["message", "follow_up"],
      };
    } else if (ch === "linkedin_message") {
      channelProperties.linkedin_message = {
        type: "object",
        properties: {
          connection_note: { type: "string", description: "Connection request note (max 300 chars)" },
          message: { type: "string", description: "Main message after connecting" },
          follow_up: { type: "string" },
        },
        required: ["connection_note", "message"],
      };
    } else if (ch === "youtube_email") {
      channelProperties.youtube_email = {
        type: "object",
        properties: {
          subject: { type: "string" },
          body: { type: "string" },
          follow_up_subject: { type: "string" },
          follow_up_body: { type: "string" },
        },
        required: ["subject", "body"],
      };
    } else if (ch === "contact_form") {
      channelProperties.contact_form = {
        type: "object",
        properties: {
          name_field: { type: "string" },
          email_field: { type: "string" },
          subject_field: { type: "string" },
          message_field: { type: "string" },
        },
        required: ["message_field"],
      };
    } else if (ch === "direct_email") {
      channelProperties.direct_email = {
        type: "object",
        properties: {
          subject: { type: "string" },
          body: { type: "string" },
          follow_up_subject: { type: "string" },
          follow_up_body: { type: "string" },
        },
        required: ["subject", "body"],
      };
    }
  }

  const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Generate outreach drafts for ${target_name} across these channels: ${viableChannels.join(", ")}` },
      ],
      tools: [{
        type: "function",
        function: {
          name: "generate_outreach_drafts",
          description: "Generate personalized outreach drafts",
          parameters: {
            type: "object",
            properties: {
              target_name: { type: "string" },
              personalization_notes: { type: "string", description: "What makes this outreach specific to the target" },
              recommended_channel: { type: "string", enum: viableChannels },
              drafts: { type: "object", properties: channelProperties },
            },
            required: ["target_name", "personalization_notes", "recommended_channel", "drafts"],
          },
        },
      }],
      tool_choice: { type: "function", function: { name: "generate_outreach_drafts" } },
    }),
  });

  if (!aiResponse.ok) {
    const errText = await aiResponse.text();
    console.error("AI draft generation failed:", aiResponse.status, errText);
    if (aiResponse.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiResponse.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: "Draft generation failed" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const aiData = await aiResponse.json();
  const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
  let drafts;
  try {
    drafts = JSON.parse(toolCall.function.arguments);
  } catch {
    return new Response(JSON.stringify({ error: "Failed to parse AI-generated drafts" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Add channel metadata and audit link
  const enriched = {
    ...drafts,
    channel_definitions: Object.fromEntries(
      viableChannels.map(ch => [ch, CHANNEL_DEFINITIONS[ch as keyof typeof CHANNEL_DEFINITIONS]])
    ),
    audit_link: auditLink,
    generated_at: new Date().toISOString(),
  };

  return new Response(JSON.stringify(enriched), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
