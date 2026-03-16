import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Parsed influencer list — we store it inline so the function is self-contained
const INFLUENCER_LIST = [
  // Tier 1 — Flagship (#1–10)
  { num: 1, name: "Matt Wolfe", platform: "YouTube", subs: "~1M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@maboroshi" },
  { num: 2, name: "The AI Advantage (Igor Pogany)", platform: "YouTube", subs: "~600K", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@TheAIAdvantage" },
  { num: 3, name: "Liam Ottley", platform: "YouTube", subs: "~700K", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@LiamOttley" },
  { num: 4, name: "Greg Isenberg", platform: "YouTube", subs: "~500K", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@GregIsenberg" },
  { num: 5, name: "Riley Brown", platform: "YouTube", subs: "~400K", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@rileybrown_ai" },
  { num: 6, name: "Fireship (Jeff Delaney)", platform: "YouTube", subs: "~3M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@Fireship" },
  { num: 7, name: "Two Minute Papers", platform: "YouTube", subs: "~1.5M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@TwoMinutePapers" },
  { num: 8, name: "Lex Fridman", platform: "YouTube", subs: "~4.5M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@lexfridman" },
  { num: 9, name: "3Blue1Brown", platform: "YouTube", subs: "~6M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@3blue1brown" },
  { num: 10, name: "MKBHD", platform: "YouTube", subs: "~19M", category: "AI & Tech", tier: "Tier 1", url: "https://youtube.com/@mkbhd" },
  // Tier 2 — AI Niche (#11–20)
  { num: 11, name: "AI Jason", platform: "YouTube", subs: "~250K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@AIJason" },
  { num: 12, name: "Yannic Kilcher", platform: "YouTube", subs: "~250K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@YannicKilcher" },
  { num: 13, name: "Corbin Brown", platform: "YouTube", subs: "~200K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@CorbinBrown" },
  { num: 14, name: "All About AI", platform: "YouTube", subs: "~300K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@AllAboutAI" },
  { num: 15, name: "WorldofAI", platform: "YouTube", subs: "~350K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@WorlofAI" },
  { num: 16, name: "Prompt Engineering", platform: "YouTube", subs: "~250K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@PromptEngineering" },
  { num: 17, name: "David Ondrej", platform: "YouTube", subs: "~200K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@DavidOndrej" },
  { num: 18, name: "Skills Factory", platform: "YouTube", subs: "~150K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@SkillsFactory" },
  { num: 19, name: "Skill Leap AI", platform: "YouTube", subs: "~400K", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@SkillLeapAI" },
  { num: 20, name: "Kevin Stratvert", platform: "YouTube", subs: "~1.5M", category: "AI & Tech", tier: "Tier 2", url: "https://youtube.com/@KevinStratvert" },
  // Tier 3 — Tech / Developer (#21–50)
  { num: 21, name: "Collin Michael", platform: "YouTube", subs: "~50K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@CollinMichael" },
  { num: 22, name: "Tina Huang", platform: "YouTube", subs: "~500K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@TinaHuang" },
  { num: 23, name: "Nicholas Renotte", platform: "YouTube", subs: "~300K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@NicholasRenotte" },
  { num: 24, name: "Sentdex (Harrison Kinsley)", platform: "YouTube", subs: "~1.3M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@sentdex" },
  { num: 25, name: "Code With Antonio", platform: "YouTube", subs: "~300K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@codewithantonio" },
  { num: 26, name: "Web Dev Simplified", platform: "YouTube", subs: "~1.5M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@WebDevSimplified" },
  { num: 27, name: "Traversy Media", platform: "YouTube", subs: "~2.2M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@TraversyMedia" },
  { num: 28, name: "TechLead", platform: "YouTube", subs: "~1M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@TechLead" },
  { num: 29, name: "Krish Naik", platform: "YouTube", subs: "~1M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@krishnaik06" },
  { num: 30, name: "Patrick Loeber", platform: "YouTube", subs: "~250K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@PatrickLoeber" },
  { num: 31, name: "James Briggs", platform: "YouTube", subs: "~200K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@jamesbriggs" },
  { num: 32, name: "Dave Ebbelaar", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@DaveEbbelaar" },
  { num: 33, name: "Matthew Berman", platform: "YouTube", subs: "~400K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@MatthewBerman" },
  { num: 34, name: "Wes Roth", platform: "YouTube", subs: "~250K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@WesRoth" },
  { num: 35, name: "AI Explained", platform: "YouTube", subs: "~300K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@AIExplained" },
  { num: 36, name: "Bycloud", platform: "YouTube", subs: "~300K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@bycloud" },
  { num: 37, name: "Assembly AI", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@AssemblyAI" },
  { num: 38, name: "Theo (t3.gg)", platform: "YouTube", subs: "~500K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@t3dotgg" },
  { num: 39, name: "Beyond Fireship", platform: "YouTube", subs: "~200K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@BeyondFireship" },
  { num: 40, name: "NetworkChuck", platform: "YouTube", subs: "~4M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@NetworkChuck" },
  { num: 41, name: "Jeff Su", platform: "YouTube", subs: "~1M", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@JeffSu" },
  { num: 42, name: "Sam Witteveen", platform: "YouTube", subs: "~50K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@SamWitteveen" },
  { num: 43, name: "Maya Akim", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@MayaAkim" },
  { num: 44, name: "Futurepedia", platform: "YouTube", subs: "~150K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@Futurepedia" },
  { num: 45, name: "AI Andy", platform: "YouTube", subs: "~150K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@AIAndy" },
  { num: 46, name: "Berman Brothers", platform: "YouTube", subs: "~50K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@BermanBrothers" },
  { num: 47, name: "Nate Herk", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@NateHerk" },
  { num: 48, name: "Dan Martell", platform: "YouTube", subs: "~500K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@DanMartell" },
  { num: 49, name: "Molly Keyser", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@MollyKeyser" },
  { num: 50, name: "Jason Lee", platform: "YouTube", subs: "~100K", category: "AI & Tech", tier: "Tier 3", url: "https://youtube.com/@JasonLee" },
];

const SAMPLE_REPORT_TEMPLATE = `# Creator Intelligence Report

## {CREATOR_NAME} — {NICHE} Ecosystem Audit

**Prepared by Glass AI** | {DATE} | Confidential

---

> This report was generated by Glass AI's Creator Intelligence engine. It analyzes public data across YouTube, X (Twitter), and web presence to surface actionable revenue and growth insights that most creators miss.

---

## Report Sections Required:
1. Executive Summary with metrics table
2. Revenue Leak Analysis (sponsorship underpricing, publishing timing, monetization gaps)
3. Content Gap Analysis (trending topics missed)
4. Thumbnail & CTR Forensics
5. Collaboration Opportunities
6. Sponsor Match Analysis
7. Platform Diversification Score
8. Total Identified Opportunity summary table
9. About This Report (Glass AI CTA)`;

const CHUNK_SIZE = 5;
const STALE_PROCESSING_MINUTES = 15;

type BatchTarget = {
  num: number;
  name: string;
  platform: string;
  subs: string;
  category: string;
  tier: string;
  url: string;
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const staleCutoffIso = () =>
  new Date(Date.now() - STALE_PROCESSING_MINUTES * 60 * 1000).toISOString();

async function markStaleProcessingAsFailed(adminClient: ReturnType<typeof createClient>, userId: string, batchId?: string) {
  let query = adminClient
    .from("creator_reports")
    .update({
      status: "failed",
      error_message: `Timed out after ${STALE_PROCESSING_MINUTES} minutes`,
      completed_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("status", "processing")
    .lt("updated_at", staleCutoffIso());

  if (batchId) {
    query = query.eq("batch_id", batchId);
  }

  await query;
}

async function fetchBatchSummary(adminClient: ReturnType<typeof createClient>, userId: string, batchId: string) {
  const { data: reports, error } = await adminClient
    .from("creator_reports")
    .select("id, influencer_name, influencer_number, status, shared_page_slug, error_message, completed_at")
    .eq("user_id", userId)
    .eq("batch_id", batchId)
    .order("influencer_number");

  if (error) throw error;

  const rows = reports || [];
  const total = rows.length;
  const completed = rows.filter((r: any) => r.status === "completed").length;
  const failed = rows.filter((r: any) => r.status === "failed").length;
  const processing = rows.filter((r: any) => r.status === "processing").length;
  const pending = rows.filter((r: any) => r.status === "pending").length;

  return {
    total,
    completed,
    failed,
    processing,
    pending,
    reports: rows,
  };
}

async function processSingleTarget(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  batchId: string,
  target: BatchTarget,
  firecrawlKey: string,
  lovableKey: string,
): Promise<Record<string, unknown>> {
  try {
    console.log(`[batch] Processing #${target.num}: ${target.name}`);

    await adminClient
      .from("creator_reports")
      .update({ status: "processing", error_message: null })
      .eq("user_id", userId)
      .eq("batch_id", batchId)
      .eq("influencer_number", target.num);

    // Scrape and search in parallel
    const [scrapeRes, searchRes] = await Promise.all([
      fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${firecrawlKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: target.url,
          formats: ["markdown"],
          onlyMainContent: true,
          waitFor: 3000,
        }),
      }),
      fetch("https://api.firecrawl.dev/v1/search", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${firecrawlKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: `${target.name} YouTube channel analytics revenue sponsorships audience`,
          limit: 3,
        }),
      }),
    ]);

    const scrapeText = await scrapeRes.text();
    if (!scrapeRes.ok) {
      throw new Error(`Scrape error ${scrapeRes.status}: ${scrapeText.slice(0, 200)}`);
    }
    let scrapeData: any = {};
    try { scrapeData = JSON.parse(scrapeText); } catch { scrapeData = {}; }
    const channelMarkdown = scrapeData?.data?.markdown || scrapeData?.markdown || "";

    const searchText = await searchRes.text();
    if (!searchRes.ok) {
      throw new Error(`Search error ${searchRes.status}: ${searchText.slice(0, 200)}`);
    }
    let searchData: any = {};
    try { searchData = JSON.parse(searchText); } catch { searchData = {}; }
    const searchContext = (searchData?.data || [])
      .map((r: any) => `[${r.title}]: ${r.description || ""}`)
      .join("\n");

    const now = new Date();
    const dateStr = `${now.toLocaleString("default", { month: "long" })} ${now.getFullYear()}`;

    const prompt = `You are Glass AI's Creator Intelligence engine. Generate a comprehensive, data-driven Creator Intelligence Report.

CREATOR: ${target.name}
CHANNEL URL: ${target.url}
PLATFORM: ${target.platform}
SUBSCRIBERS: ${target.subs}
CATEGORY: ${target.category}

SCRAPED CHANNEL DATA:
${channelMarkdown.slice(0, 8000)}

WEB SEARCH CONTEXT:
${searchContext.slice(0, 3000)}

Generate the report in markdown following this exact structure:
${SAMPLE_REPORT_TEMPLATE.replace("{CREATOR_NAME}", target.name).replace("{NICHE}", target.category).replace("{DATE}", dateStr)}

CRITICAL RULES:
- Use specific numbers, percentages, and dollar amounts
- When exact data isn't available, provide reasonable estimates based on industry benchmarks and label them as estimates
- Include tables with Current vs Opportunity columns
- Use emoji indicators: 🔴 High priority, 🟡 Medium, 🟢 Low
- Each recommendation needs an "Estimated monthly impact" line
- End with a total "money left on the table" estimate
- Include "About This Report" section: explain this report was generated by Glass AI's Creator Intelligence engine using advanced AI to analyze creator data across YouTube and other platforms. Mention it provides actionable insights for revenue growth, content optimization, and audience engagement — the kind of data-driven strategies typically reserved for large media companies. Include a compelling CTA like "Want to see your full analytics dashboard? Visit glassai.lovable.app to unlock deeper insights and real-time tracking for your brand." Do NOT mention innov8.healthcare in this section.
- Be specific, not generic — reference their actual content and niche`;

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      throw new Error(`AI error ${aiRes.status}: ${errText.slice(0, 200)}`);
    }

    const aiData = await aiRes.json();
    const reportMarkdown = aiData.choices?.[0]?.message?.content || "";

    if (reportMarkdown.length < 500) {
      throw new Error("Generated report too short");
    }

    const htmlPrompt = `Convert this Creator Intelligence Report into a beautiful, self-contained HTML page.

REPORT MARKDOWN:
${reportMarkdown}

Requirements:
- Single file, inline CSS, no external dependencies except Google Fonts (Inter + JetBrains Mono)
- Dark theme: background #0a0a0f, cards #14141f, accent teal #14B8A6
- Beautiful responsive design, mobile-friendly
- Tables styled with alternating row colors
- Subtle CSS fade-in animations
- "Made with Glass AI" footer linking to https://glassai.lovable.app
- "Get Your Free Audit →" CTA button linking to https://glassai.lovable.app
- Print-friendly styles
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
      throw new Error(`HTML generation failed: ${errText.slice(0, 200)}`);
    }

    const htmlData = await htmlRes.json();
    let html = htmlData.choices?.[0]?.message?.content || "";
    html = html.replace(/^```html?\s*/i, "").replace(/\s*```$/i, "").trim();

    const cleanName = target.name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
    const slugBase = cleanName.toLowerCase().replace(/\s+/g, "-").slice(0, 30);
    const slug = `audit-${slugBase}-${crypto.randomUUID().slice(0, 6)}`;
    const title = `Creator Audit — ${cleanName}`;

    const { data: page, error: pageErr } = await adminClient
      .from("shared_pages")
      .insert({
        owner_id: userId,
        title,
        slug,
        page_type: "creator-audit",
        content: {
          html,
          report_markdown: reportMarkdown,
          channel_url: target.url,
          creator_name: cleanName,
          generated_at: new Date().toISOString(),
        },
        is_public: true,
      })
      .select("id, slug")
      .single();

    if (pageErr) throw pageErr;

    await adminClient
      .from("creator_reports")
      .update({
        status: "completed",
        report_markdown: reportMarkdown,
        shared_page_id: page.id,
        shared_page_slug: slug,
        completed_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("batch_id", batchId)
      .eq("influencer_number", target.num);

    console.log(`[batch] ✅ #${target.num} ${target.name} → /s/${slug}`);
    return { num: target.num, name: target.name, slug, status: "completed" };
  } catch (err: any) {
    console.error(`[batch] ❌ #${target.num} ${target.name}:`, err.message);

    await adminClient
      .from("creator_reports")
      .update({
        status: "failed",
        error_message: err.message?.slice(0, 500),
        completed_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("batch_id", batchId)
      .eq("influencer_number", target.num);

    return { num: target.num, name: target.name, status: "failed", error: err.message };
  }
}

async function processTargetChunk(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  batchId: string,
  targets: BatchTarget[],
  firecrawlKey: string,
  lovableKey: string,
) {
  // Process all targets in parallel
  const settled = await Promise.allSettled(
    targets.map(target =>
      processSingleTarget(adminClient, userId, batchId, target, firecrawlKey, lovableKey)
    )
  );

  return settled.map(r => r.status === "fulfilled" ? r.value : { status: "failed", error: String(r.reason) });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");

    if (!firecrawlKey || !lovableKey) {
      throw new Error("Missing required API keys (FIRECRAWL_API_KEY or LOVABLE_API_KEY)");
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const body = await req.json();
    const { action = "start", range, batch_id: existingBatchId, custom_targets } = body;

    // ── Server-side cron auto-continue (no user auth needed) ──
    if (action === "cron-continue") {
      // Find ALL active batches across all users that have pending work
      const { data: activeBatches, error: batchErr } = await adminClient
        .from("creator_reports")
        .select("batch_id, user_id")
        .eq("status", "pending")
        .not("batch_id", "is", null)
        .limit(100);

      if (batchErr) throw batchErr;

      // Deduplicate by batch_id
      const batchMap = new Map<string, string>();
      for (const row of activeBatches || []) {
        if (row.batch_id && !batchMap.has(row.batch_id)) {
          batchMap.set(row.batch_id, row.user_id);
        }
      }

      if (batchMap.size === 0) {
        return json({ message: "No active batches", processed: 0 });
      }

      let totalProcessed = 0;
      const batchResults: Array<Record<string, unknown>> = [];

      for (const [batchId, userId] of batchMap) {
        // Check if there's already something processing for this batch
        const { data: processingRows } = await adminClient
          .from("creator_reports")
          .select("id")
          .eq("batch_id", batchId)
          .eq("status", "processing")
          .limit(1);

        if (processingRows && processingRows.length > 0) {
          // Mark stale ones first
          await markStaleProcessingAsFailed(adminClient, userId, batchId);
          // Re-check
          const { data: stillProcessing } = await adminClient
            .from("creator_reports")
            .select("id")
            .eq("batch_id", batchId)
            .eq("status", "processing")
            .limit(1);
          if (stillProcessing && stillProcessing.length > 0) {
            batchResults.push({ batch_id: batchId, skipped: true, reason: "already processing" });
            continue;
          }
        }

        // Get next chunk of pending reports
        const { data: pendingRows, error: pendingError } = await adminClient
          .from("creator_reports")
          .select("influencer_number, influencer_name, platform, subscribers, category, tier, channel_url")
          .eq("user_id", userId)
          .eq("batch_id", batchId)
          .eq("status", "pending")
          .order("influencer_number")
          .limit(CHUNK_SIZE);

        if (pendingError || !pendingRows || pendingRows.length === 0) continue;

        const targets: BatchTarget[] = pendingRows.map((row: any) => ({
          num: row.influencer_number,
          name: row.influencer_name,
          platform: row.platform || "YouTube",
          subs: row.subscribers || "Unknown",
          category: row.category || "Creator",
          tier: row.tier || "Custom",
          url: row.channel_url,
        }));

        const results = await processTargetChunk(adminClient, userId, batchId, targets, firecrawlKey, lovableKey);
        totalProcessed += results.length;
        batchResults.push({ batch_id: batchId, user_id: userId, processed: results.length, results });

        // Only process one batch per cron tick to stay within timeout
        break;
      }

      console.log(`[batch-cron] Processed ${totalProcessed} reports across ${batchResults.length} batches`);
      return json({ message: "Cron continue complete", totalProcessed, batches: batchResults });
    }

    // ── User-authenticated actions ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing auth");

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) throw new Error("Unauthorized");

    await markStaleProcessingAsFailed(adminClient, user.id, action === "start" ? undefined : existingBatchId);

    if (action === "status") {
      if (!existingBatchId) throw new Error("Missing batch_id for status action");
      const summary = await fetchBatchSummary(adminClient, user.id, existingBatchId);
      return json({ batch_id: existingBatchId, ...summary });
    }

    if (action === "continue") {
      if (!existingBatchId) throw new Error("Missing batch_id for continue action");

      const { data: pendingRows, error: pendingError } = await adminClient
        .from("creator_reports")
        .select("influencer_number, influencer_name, platform, subscribers, category, tier, channel_url")
        .eq("user_id", user.id)
        .eq("batch_id", existingBatchId)
        .eq("status", "pending")
        .order("influencer_number")
        .limit(CHUNK_SIZE);

      if (pendingError) throw pendingError;

      const targets: BatchTarget[] = (pendingRows || []).map((row: any) => ({
        num: row.influencer_number,
        name: row.influencer_name,
        platform: row.platform || "YouTube",
        subs: row.subscribers || "Unknown",
        category: row.category || "Creator",
        tier: row.tier || "Custom",
        url: row.channel_url,
      }));

      const results = await processTargetChunk(
        adminClient,
        user.id,
        existingBatchId,
        targets,
        firecrawlKey,
        lovableKey,
      );

      const summary = await fetchBatchSummary(adminClient, user.id, existingBatchId);

      return json({
        batch_id: existingBatchId,
        processed_now: results.length,
        results,
        ...summary,
      });
    }

    const batchId = `batch-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;

    let targets: BatchTarget[];
    if (custom_targets && Array.isArray(custom_targets) && custom_targets.length > 0) {
      targets = custom_targets
        .map((t: any, i: number) => ({
          num: 1000 + i,
          name: (t.name || "").trim(),
          platform: (t.platform || "YouTube").trim(),
          subs: (t.subs || t.subscribers || "Unknown").trim(),
          category: (t.category || t.niche || "Creator").trim(),
          tier: "Custom",
          url: (t.url || t.channel_url || "").trim(),
        }))
        .filter((t) => t.name && t.url);

      if (targets.length === 0) {
        throw new Error("No valid targets found in uploaded data. Each row needs at least a 'name' and 'url'.");
      }
    } else {
      const startNum = range?.start || 1;
      const endNum = range?.end || 50;
      targets = INFLUENCER_LIST.filter((i) => i.num >= startNum && i.num <= endNum).map((t) => ({
        num: t.num,
        name: t.name,
        platform: t.platform,
        subs: t.subs,
        category: t.category,
        tier: t.tier,
        url: t.url,
      }));
    }

    if (targets.length === 0) throw new Error("No influencers found for the given criteria");

    const { data: existingReports } = await adminClient
      .from("creator_reports")
      .select("influencer_name, status")
      .eq("user_id", user.id)
      .in("influencer_name", targets.map((t) => t.name))
      .in("status", ["completed", "processing"]);

    const existingNames = new Set((existingReports || []).map((r: any) => r.influencer_name));
    const newTargets = targets.filter((t) => !existingNames.has(t.name));

    if (newTargets.length === 0) {
      return json({
        batch_id: batchId,
        total: 0,
        message: "All creators in this batch already have reports",
        skipped: existingNames.size,
      });
    }

    await adminClient
      .from("creator_reports")
      .delete()
      .eq("user_id", user.id)
      .in("influencer_name", newTargets.map((t) => t.name))
      .in("status", ["pending", "failed"]);

    const pendingRows = newTargets.map((t) => ({
      user_id: user.id,
      influencer_name: t.name,
      influencer_number: t.num,
      category: t.category,
      tier: t.tier,
      platform: t.platform,
      channel_url: t.url,
      subscribers: t.subs,
      status: "pending",
      batch_id: batchId,
    }));

    const { error: insertErr } = await adminClient.from("creator_reports").insert(pendingRows);
    if (insertErr) throw insertErr;

    const immediate = newTargets.slice(0, CHUNK_SIZE);
    const results = await processTargetChunk(
      adminClient,
      user.id,
      batchId,
      immediate,
      firecrawlKey,
      lovableKey,
    );

    const summary = await fetchBatchSummary(adminClient, user.id, batchId);

    return json({
      batch_id: batchId,
      total: newTargets.length,
      processed_now: results.length,
      skipped: existingNames.size,
      results,
      ...summary,
      message:
        summary.pending > 0
          ? `Processed ${results.length} now. Continue calling with action:"continue" until pending is 0.`
          : "Batch complete",
    });
  } catch (err: any) {
    console.error("[batch-creator-reports] Error:", err);
    return json({ error: err.message }, 400);
  }
});
