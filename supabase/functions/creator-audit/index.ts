import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const REPORT_SECTIONS = [
  "Revenue Leak Analysis (sponsorship underpricing, publishing time mismatch, monetization gaps)",
  "Content Gap Analysis (trending topics competitors covered that this creator hasn't)",
  "Thumbnail Forensics (CTR patterns, style changes, element-by-element scoring)",
  "Collaboration Opportunities (complementary channels with low audience overlap)",
  "Sponsor Match Analysis (brand fits based on content vertical and audience demographics)",
  "Platform Diversification Score (risk assessment across platforms + missing revenue streams)",
];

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

    const { channel_url, creator_name } = await req.json();
    if (!channel_url) throw new Error("channel_url is required");

    // ── Step 1: Scrape YouTube channel via Firecrawl ──
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlKey) throw new Error("FIRECRAWL_API_KEY not configured");

    console.log(`[creator-audit] Scraping channel: ${channel_url}`);

    // Scrape the main channel page
    const scrapeRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${firecrawlKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: channel_url,
        formats: ["markdown"],
        onlyMainContent: true,
        waitFor: 3000,
      }),
    });

    const scrapeData = await scrapeRes.json();
    const channelMarkdown = scrapeData?.data?.markdown || scrapeData?.markdown || "";
    const channelTitle = scrapeData?.data?.metadata?.title || scrapeData?.metadata?.title || creator_name || "Unknown Creator";

    // Also scrape the videos tab for content analysis
    const videosUrl = channel_url.replace(/\/?$/, "/videos");
    const videosRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${firecrawlKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: videosUrl,
        formats: ["markdown"],
        onlyMainContent: true,
        waitFor: 3000,
      }),
    });

    const videosData = await videosRes.json();
    const videosMarkdown = videosData?.data?.markdown || videosData?.markdown || "";

    // Search for competitor/industry context
    const searchRes = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${firecrawlKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `${channelTitle} YouTube channel analytics audience size sponsorships revenue`,
        limit: 5,
      }),
    });

    const searchData = await searchRes.json();
    const searchContext = (searchData?.data || [])
      .map((r: any) => `[${r.title}]: ${r.description || ""}`)
      .join("\n");

    console.log(`[creator-audit] Scraped ${channelMarkdown.length + videosMarkdown.length} chars of channel data, ${searchContext.length} chars of search context`);

    // ── Step 2: Fetch planning context (Superpowers methodology) ──
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    let planningPrefix = "";
    try {
      const planningRes = await fetch(`${supabaseUrl}/functions/v1/planning-context`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify({ skill_id: "creator-audit", context: { channel_url, creator_name: creator_name || channelTitle } }),
      });
      const planningData = await planningRes.json();
      if (planningData.success) {
        planningPrefix = planningData.system_prompt_prefix;
        console.log(`[creator-audit] Loaded planning context (${planningPrefix.length} chars)`);
      }
    } catch (e) {
      console.warn("[creator-audit] Planning context unavailable, proceeding without:", e.message);
    }

    // ── Step 3: Generate the audit report via Lovable AI ──
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) throw new Error("LOVABLE_API_KEY not configured");

    const analysisPrompt = `${planningPrefix ? planningPrefix + "\n\n---\n\n" : ""}You are Glass AI's Creator Intelligence engine. Generate a comprehensive Creator Intelligence Report for the following YouTube channel.

CHANNEL DATA (scraped from YouTube):
${channelMarkdown.slice(0, 8000)}

RECENT VIDEOS:
${videosMarkdown.slice(0, 6000)}

WEB SEARCH CONTEXT:
${searchContext.slice(0, 3000)}

CREATOR NAME: ${creator_name || channelTitle}
CHANNEL URL: ${channel_url}

Generate a detailed report following this EXACT structure. Use specific numbers, percentages, and dollar amounts. When exact data isn't available, provide reasonable estimates based on industry benchmarks and clearly label them as estimates.

Report sections (ALL required):
${REPORT_SECTIONS.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Also include:
- Executive Summary with a table of metrics vs opportunities
- "Total Identified Opportunity" summary table at the end
- Bottom-line dollar estimate of monthly revenue being left on the table

FORMATTING RULES:
- Use markdown with tables, bold, and emoji indicators (🔴 High, 🟡 Medium, 🟢 Low)
- Start with "# Creator Intelligence Report" and "## [Creator Name] — [Niche] Ecosystem Audit"
- Include "Prepared by Glass AI | [current month/year] | Confidential" subtitle
- End with "About This Report" section: explain this report was generated by Glass AI's Creator Intelligence engine using advanced AI to analyze creator data across YouTube and other platforms. Mention it provides actionable insights for revenue growth, content optimization, and audience engagement — the kind of data-driven strategies typically reserved for large media companies. Include a compelling CTA like "Want to see your full analytics dashboard? Visit glassai.dev to unlock deeper insights and real-time tracking for your brand."
- Be specific, data-driven, and actionable — avoid generic advice
- Each recommendation should include an "Estimated monthly impact" line

IMPORTANT: Your output will be scored against a verification checklist. Ensure every claim cites evidence, every recommendation is quantified, and all required dimensions are covered.`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: analysisPrompt }],
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error(`[creator-audit] AI error: ${aiRes.status} ${errText}`);
      throw new Error(`AI generation failed (${aiRes.status})`);
    }

    const aiData = await aiRes.json();
    const reportMarkdown = aiData.choices?.[0]?.message?.content || "";

    if (!reportMarkdown || reportMarkdown.length < 500) {
      throw new Error("AI generated insufficient report content");
    }

    // ── Step 4: Validate output (Superpowers review gate) ──
    let validationResult = null;
    try {
      const validateRes = await fetch(`${supabaseUrl}/functions/v1/validate-output`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify({ output: reportMarkdown, skill_id: "creator-audit", source_function: "creator-audit" }),
      });
      const validateData = await validateRes.json();
      if (validateData.success) {
        validationResult = validateData.validation;
        console.log(`[creator-audit] Validation: ${validationResult.overall_score}/100 | Passed: ${validationResult.passed} | Flags: ${validationResult.flags.length}`);
      }
    } catch (e) {
      console.warn("[creator-audit] Validation unavailable, proceeding:", e.message);
    }

    console.log(`[creator-audit] Generated ${reportMarkdown.length} char report`);

    // ── Step 3: Generate micro-site HTML from the report ──
    const cleanName = (creator_name || channelTitle).replace(/[^a-zA-Z0-9\s]/g, "").trim();
    const slugBase = cleanName.toLowerCase().replace(/\s+/g, "-").slice(0, 30);
    const slug = `audit-${slugBase}-${crypto.randomUUID().slice(0, 6)}`;

    const htmlPrompt = `Convert this Creator Intelligence Report into a beautiful, self-contained HTML page. 

REPORT MARKDOWN:
${reportMarkdown}

Requirements:
- Single file, inline CSS, no external dependencies except Google Fonts
- Use a dark theme with teal (#14B8A6) accent color to match the Glass AI brand
- Beautiful responsive design, mobile-friendly
- Tables should be styled and scrollable on mobile
- Include subtle CSS animations (fade-ins)
- Add a "Made with Glass AI" footer linking to https://glassai.dev
- Add a "Get Your Free Audit →" CTA button linking to https://glassai.dev
- Include print-friendly styles (@media print)
- Return ONLY the complete HTML document, no markdown fences`;

    const htmlRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: htmlPrompt }],
      }),
    });

    if (!htmlRes.ok) {
      const errText = await htmlRes.text();
      console.error(`[creator-audit] HTML gen error: ${htmlRes.status} ${errText}`);
      throw new Error("HTML generation failed");
    }

    const htmlData = await htmlRes.json();
    let html = htmlData.choices?.[0]?.message?.content || "";
    html = html.replace(/^```html?\s*/i, "").replace(/\s*```$/i, "").trim();

    // ── Step 4: Save to shared_pages + user_creations ──
    const title = `Creator Audit — ${cleanName}`;

    const { data: page, error: insertErr } = await supabase
      .from("shared_pages")
      .insert({
        owner_id: user.id,
        title,
        slug,
        page_type: "creator-audit",
        content: {
          html,
          report_markdown: reportMarkdown,
          channel_url,
          creator_name: cleanName,
          generated_at: new Date().toISOString(),
        },
        is_public: true,
      })
      .select("id, slug")
      .single();

    if (insertErr) throw insertErr;

    // Save to creations gallery
    await supabase.from("user_creations").insert({
      user_id: user.id,
      title,
      creation_type: "creator-audit",
      content: {
        html_length: html.length,
        report_length: reportMarkdown.length,
        slug,
        channel_url,
        creator_name: cleanName,
      },
      shared_page_id: page.id,
      status: "published",
      share_url: `/s/${slug}`,
    });

    console.log(`[creator-audit] Published at /s/${slug}`);

    return new Response(
      JSON.stringify({
        slug,
        page_id: page.id,
        title,
        share_url: `/s/${slug}`,
        report_length: reportMarkdown.length,
        html_length: html.length,
        validation: validationResult ? {
          score: validationResult.overall_score,
          passed: validationResult.passed,
          flags_count: validationResult.flags.length,
          quality: validationResult.quality,
        } : null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[creator-audit] Error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
