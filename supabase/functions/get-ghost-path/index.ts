import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/** Allowed domains for Sentinel matching */
const ALLOWED_DOMAINS = new Set([
  "irs.gov",
  "uspto.gov",
  "healthcare.gov",
  "healthsherpa.com",
]);

/** Extract the registrable domain from a URL or hostname */
function extractDomain(input: string): string | null {
  try {
    let hostname = input;
    if (input.startsWith("http")) {
      hostname = new URL(input).hostname;
    }
    // Strip www. and any leading subdomain to get registrable domain
    const parts = hostname.split(".");
    if (parts.length >= 2) {
      return parts.slice(-2).join(".");
    }
    return hostname;
  } catch {
    return null;
  }
}

/** Simple fuzzy match: checks if any label words overlap substantially with intent text */
function fuzzyMatch(intent: string, labels: string[]): number {
  const intentLower = intent.toLowerCase().trim();
  let bestScore = 0;

  for (const label of labels) {
    const labelLower = label.toLowerCase().trim();

    // Exact match
    if (intentLower === labelLower) return 1.0;

    // Check if intent is contained in label or vice versa
    if (labelLower.includes(intentLower) || intentLower.includes(labelLower)) {
      bestScore = Math.max(bestScore, 0.85);
      continue;
    }

    // Word overlap scoring
    const intentWords = new Set(intentLower.split(/\s+/));
    const labelWords = new Set(labelLower.split(/\s+/));
    const overlap = [...intentWords].filter((w) => labelWords.has(w)).length;
    const maxLen = Math.max(intentWords.size, labelWords.size);
    if (maxLen > 0) {
      bestScore = Math.max(bestScore, overlap / maxLen);
    }
  }

  return bestScore;
}

/** Check if the current URL matches any of the path's url_patterns (glob-style) */
function urlMatches(currentUrl: string, patterns: string[]): boolean {
  if (!patterns || patterns.length === 0) return true; // No patterns = match any page on this domain

  for (const pattern of patterns) {
    // Convert glob pattern to regex
    const escaped = pattern
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*");
    const regex = new RegExp(`^${escaped}$`, "i");
    if (regex.test(currentUrl)) return true;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { currentUrl, intent } = body;

    if (!currentUrl || !intent) {
      return new Response(
        JSON.stringify({ error: "currentUrl and intent are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const domain = extractDomain(currentUrl);
    if (!domain || !ALLOWED_DOMAINS.has(domain)) {
      return new Response(
        JSON.stringify({ matched: false, reason: "domain_not_supported" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Query glass_paths for this domain
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!
    );

    const { data: paths, error } = await supabase
      .from("glass_paths")
      .select("*")
      .eq("domain", domain)
      .eq("verified_status", "demo_ready");

    if (error) {
      return new Response(
        JSON.stringify({ matched: false, error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!paths || paths.length === 0) {
      return new Response(
        JSON.stringify({ matched: false, reason: "no_paths_for_domain" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Score each path by intent match + URL match
    let bestMatch: typeof paths[0] | null = null;
    let bestScore = 0;

    for (const path of paths) {
      const intentScore = fuzzyMatch(intent, [
        path.intent_name.replace(/_/g, " "),
        ...(path.labels || []),
      ]);

      // Boost score if URL also matches patterns
      const urlBonus = urlMatches(currentUrl, path.url_patterns || []) ? 0.1 : 0;
      const totalScore = intentScore + urlBonus;

      if (totalScore > bestScore && intentScore >= 0.3) {
        bestScore = totalScore;
        bestMatch = path;
      }
    }

    if (!bestMatch) {
      return new Response(
        JSON.stringify({ matched: false, reason: "no_intent_match", domain }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        matched: true,
        pathId: bestMatch.id,
        intentName: bestMatch.intent_name,
        planText: bestMatch.plan_text,
        roadmapSteps: bestMatch.steps,
        selectors: bestMatch.selectors,
        domain,
        score: Math.round(bestScore * 100) / 100,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Invalid request body" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
