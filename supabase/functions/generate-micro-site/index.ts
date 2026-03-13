import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    const { template_id, template_name, answers, preview } = await req.json();

    // Use Lovable AI to generate the micro-site HTML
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
- Return ONLY the complete HTML document, no markdown code fences`;

    const aiRes = await fetch("https://ai.lovable.dev/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${lovableKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      throw new Error(`AI generation failed: ${errText}`);
    }

    const aiData = await aiRes.json();
    let html = aiData.choices?.[0]?.message?.content || "";

    // Strip markdown code fences if present
    html = html.replace(/^```html?\s*/i, "").replace(/\s*```$/i, "").trim();

    // Generate a short slug
    const slug = crypto.randomUUID().slice(0, 8);

    // Save to shared_pages
    const { data: page, error: insertErr } = await supabase
      .from("shared_pages")
      .insert({
        owner_id: user.id,
        title: preview?.title || "Untitled",
        slug,
        page_type: template_id || "micro-site",
        content: { html, answers, template_id, template_name, preview },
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
      content: { html_length: html.length, slug, template_name },
      shared_page_id: page.id,
      status: "published",
      share_url: `/s/${slug}`,
    });

    return new Response(
      JSON.stringify({ slug, page_id: page.id, html_length: html.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
