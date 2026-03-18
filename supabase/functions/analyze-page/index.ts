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
    const { url, mode = "scrape", options } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ success: false, error: "URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "Firecrawl connector not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = `https://${formattedUrl}`;
    }

    console.log(`Analyze page [${mode}]:`, formattedUrl);

    // ── "analyze" mode: scrape + AI analysis with Superpowers planning + validation ──
    if (mode === "analyze") {
      // Step 1: Scrape the page
      const scrapeRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: formattedUrl,
          formats: ["markdown", "links", "branding"],
          onlyMainContent: true,
          waitFor: options?.waitFor,
        }),
      });
      const scrapeData = await scrapeRes.json();
      const markdown = scrapeData?.data?.markdown || scrapeData?.markdown || "";
      const links = scrapeData?.data?.links || scrapeData?.links || [];
      const metadata = scrapeData?.data?.metadata || scrapeData?.metadata || {};
      const branding = scrapeData?.data?.branding || scrapeData?.branding || null;

      if (branding) {
        console.log(`[analyze-page] Brand identity extracted: ${JSON.stringify(branding).slice(0, 200)}...`);
      }

      if (!markdown || markdown.length < 50) {
        return new Response(
          JSON.stringify({ success: false, error: "Could not extract meaningful content from page" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Step 2: Fetch planning context (Superpowers methodology)
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
      const skillId = options?.skill_id || "website-audit";

      let planningPrefix = "";
      try {
        const planningRes = await fetch(`${supabaseUrl}/functions/v1/planning-context`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${anonKey}` },
          body: JSON.stringify({ skill_id: skillId, context: { url: formattedUrl, title: metadata.title, branding } }),
        });
        const planningData = await planningRes.json();
        if (planningData.success) {
          planningPrefix = planningData.system_prompt_prefix;
          console.log(`[analyze-page] Loaded planning context for skill "${skillId}" (${planningPrefix.length} chars)`);
        }
      } catch (e) {
        console.warn("[analyze-page] Planning context unavailable:", e.message);
      }

      // Step 3: AI analysis with planning context
      const lovableKey = Deno.env.get("LOVABLE_API_KEY");
      if (!lovableKey) {
        return new Response(
          JSON.stringify({ success: false, error: "AI not configured" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const brandingSection = branding ? `
BRAND IDENTITY (auto-extracted):
- Color Scheme: ${branding.colorScheme || "unknown"}
- Primary Color: ${branding.colors?.primary || "N/A"}
- Secondary Color: ${branding.colors?.secondary || "N/A"}
- Fonts: ${branding.fonts?.map((f: any) => f.family).join(", ") || "N/A"}
- Logo: ${branding.images?.logo || branding.logo || "N/A"}
` : "";

      const analysisPrompt = `${planningPrefix ? planningPrefix + "\n\n---\n\n" : ""}Analyze the following website page and provide a structured audit report.

PAGE URL: ${formattedUrl}
PAGE TITLE: ${metadata.title || "Unknown"}
PAGE DESCRIPTION: ${metadata.description || "Not available"}
${brandingSection}
PAGE CONTENT:
${markdown.slice(0, 12000)}

LINKS FOUND: ${links.length} total
${links.slice(0, 20).map((l: string) => `- ${l}`).join("\n")}

Provide a comprehensive, evidence-based analysis. Every claim must reference specific content from the page. Every recommendation must include an estimated impact. Structure your output with clear markdown headings, tables, and actionable items.

${branding ? "BRAND CONTEXT: You have the site's actual brand identity above. Use it to evaluate brand consistency, assess whether the visual identity is distinctive or generic (e.g. default AI-generated aesthetics), and recommend improvements that honor the existing brand while enhancing differentiation." : ""}

IMPORTANT: Your output will be scored against a verification checklist. Ensure specificity over generality, evidence over claims, and quantified impact for every recommendation.`;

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
        console.error(`[analyze-page] AI error: ${aiRes.status} ${errText}`);
        return new Response(
          JSON.stringify({ success: false, error: `AI analysis failed (${aiRes.status})` }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const aiData = await aiRes.json();
      const analysis = aiData.choices?.[0]?.message?.content || "";

      // Step 4: Validate output (Superpowers review gate)
      let validationResult = null;
      try {
        const validateRes = await fetch(`${supabaseUrl}/functions/v1/validate-output`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${anonKey}` },
          body: JSON.stringify({ output: analysis, skill_id: skillId, source_function: "analyze-page" }),
        });
        const validateData = await validateRes.json();
        if (validateData.success) {
          validationResult = validateData.validation;
          console.log(`[analyze-page] Validation: ${validationResult.overall_score}/100 | Passed: ${validationResult.passed}`);
        }
      } catch (e) {
        console.warn("[analyze-page] Validation unavailable:", e.message);
      }

      console.log(`[analyze-page] Analysis complete: ${analysis.length} chars`);

      return new Response(
        JSON.stringify({
          success: true,
          analysis,
          metadata,
          links_count: links.length,
          branding: branding || null,
          validation: validationResult ? {
            score: validationResult.overall_score,
            passed: validationResult.passed,
            flags_count: validationResult.flags.length,
            quality: validationResult.quality,
          } : null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Standard modes: scrape / map / search (unchanged) ──
    let endpoint: string;
    let body: Record<string, unknown>;

    switch (mode) {
      case "map":
        endpoint = "https://api.firecrawl.dev/v1/map";
        body = {
          url: formattedUrl,
          search: options?.search,
          limit: options?.limit || 100,
          includeSubdomains: options?.includeSubdomains ?? false,
        };
        break;

      case "search":
        endpoint = "https://api.firecrawl.dev/v1/search";
        body = {
          query: options?.query || formattedUrl,
          limit: options?.limit || 5,
          scrapeOptions: { formats: ["markdown"] },
        };
        break;

      case "scrape":
      default:
        endpoint = "https://api.firecrawl.dev/v1/scrape";
        body = {
          url: formattedUrl,
          formats: options?.formats || ["markdown", "links"],
          onlyMainContent: options?.onlyMainContent ?? true,
          waitFor: options?.waitFor,
        };
        break;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Firecrawl API error:", response.status, data);
      return new Response(
        JSON.stringify({ success: false, error: data.error || `Firecrawl error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Page analysis [${mode}] successful`);

    const result = mode === "scrape"
      ? {
          success: true,
          markdown: data.data?.markdown || data.markdown,
          links: data.data?.links || data.links || [],
          metadata: data.data?.metadata || data.metadata,
        }
      : { success: true, ...data };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("analyze-page error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
