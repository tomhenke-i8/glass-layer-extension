import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// ── Tier → Model routing ──
const TIER_MODELS: Record<string, string> = {
  free: "google/gemini-2.5-flash-lite",
  starter: "google/gemini-2.5-flash",
  pro: "google/gemini-2.5-pro",
  power: "openai/gpt-5",
};

const PRODUCT_TO_TIER: Record<string, string> = {
  prod_U7ujqmVaMjHzFG: "starter",
  prod_U7ujSQ9xAB3KLj: "pro",
  prod_U7ukvdx3ravwKa: "power",
};

// ── Capability descriptions for prompt injection ──
const CAPABILITY_PROMPTS: Record<string, string> = {
  sms_invites: "Include a prominent 'Text My Invite' section with a phone number input and a styled 'Send SMS Invite' button.",
  email_announce: "Add an 'Email This Announcement' section with an email input and 'Send' button, styled as a card.",
  voice_update: "Add an audio player placeholder section labeled 'Listen to a personal message' with a play button icon.",
  auto_remind: "Add a subtle banner: '📬 Guests will receive an automatic reminder 24 hours before the event.'",
  social_share: "Add a row of social share buttons (Instagram, Facebook, X/Twitter) with share icons at the bottom of the page.",
  gift_registry: "Add a tasteful 'Gift Registry' section with a gift icon and a styled link/button placeholder.",
  calendar_sync: "Add a prominent 'Add to Calendar' button section with Google Calendar, Apple Calendar, and Outlook icons.",
};

async function getUserTier(supabaseUrl: string, serviceRoleKey: string, userId: string, userEmail: string): Promise<string> {
  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return "free";

    // Quick check: look up subscription in our local table first
    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });
    const { data: sub } = await adminClient
      .from("subscriptions")
      .select("plan")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (sub?.plan && sub.plan !== "free") return sub.plan;

    return "free";
  } catch {
    return "free";
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    const { template_id, template_name, answers, preview, capabilities } = await req.json();

    // ── Determine AI model based on tier ──
    const tier = await getUserTier(supabaseUrl, serviceRoleKey, user.id, user.email || "");
    const model = TIER_MODELS[tier] || TIER_MODELS.free;
    console.log(`[generate-micro-site] tier=${tier} model=${model} capabilities=${JSON.stringify(capabilities)}`);

    // ── Build capability additions for prompt ──
    const capabilityInstructions = (capabilities || [])
      .map((id: string) => CAPABILITY_PROMPTS[id])
      .filter(Boolean)
      .join("\n- ");

    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `You are a web designer. Generate a complete, self-contained HTML page (single file, inline CSS, no external dependencies) for the following:

Type: ${template_name || template_id}
Title: ${preview?.title || "Untitled"}
Subtitle: ${preview?.subtitle || ""}
Style: ${preview?.style || "elegant"}
Color direction: ${preview?.suggestedColors || "modern"}

Content sections:
${(preview?.sections || []).map((s: any) => `## ${s.heading}\n${s.content}`).join("\n\n")}

User answers:
${Object.entries(answers || {}).map(([k, v]) => `${k}: ${v}`).join("\n")}

Requirements:
- Beautiful, modern, mobile-responsive design
- Use Google Fonts (loaded via <link>)
- Include a subtle "Made with Glass AI" footer with link to https://innov8.healthcare
- Include a "Create yours in 60 seconds →" CTA button linking to https://innov8.healthcare
- Use CSS animations for polish (fade-ins, subtle transforms)
- If there's an RSVP or sign-up section, create a styled form (non-functional placeholder)
${capabilityInstructions ? `\nAdditional features to include:\n- ${capabilityInstructions}` : ""}
- Return ONLY the complete HTML document, no markdown code fences`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!aiRes.ok) {
      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited — please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errText = await aiRes.text();
      throw new Error(`AI generation failed: ${errText}`);
    }

    const aiData = await aiRes.json();
    let html = aiData.choices?.[0]?.message?.content || "";

    // Strip markdown code fences if present
    html = html.replace(/^```html?\s*/i, "").replace(/\s*```$/i, "").trim();

    const slug = crypto.randomUUID().slice(0, 8);

    // Save to shared_pages
    const { data: page, error: insertErr } = await supabase
      .from("shared_pages")
      .insert({
        owner_id: user.id,
        title: preview?.title || "Untitled",
        slug,
        page_type: template_id || "micro-site",
        content: { html, answers, template_id, template_name, preview, capabilities, tier, model },
        is_public: true,
      })
      .select("id, slug")
      .single();

    if (insertErr) throw insertErr;

    // Also save to user_creations for the gallery
    await supabase.from("user_creations").insert({
      user_id: user.id,
      title: preview?.title || "Untitled",
      creation_type: template_id || "micro-site",
      content: { html_length: html.length, slug, template_name, capabilities, tier },
      shared_page_id: page.id,
      status: "published",
      share_url: `/s/${slug}`,
    });

    return new Response(
      JSON.stringify({ slug, page_id: page.id, html_length: html.length, model, tier }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
