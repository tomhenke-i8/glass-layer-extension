import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FIRECRAWL_V2 = "https://api.firecrawl.dev/v2";

/**
 * Scrape a mail-tester result page using Firecrawl with JSON extraction.
 */
async function scrapeMailTesterResult(firecrawlKey: string, resultUrl: string) {
  const res = await fetch(`${FIRECRAWL_V2}/scrape`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${firecrawlKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: resultUrl,
      formats: [
        "markdown",
        {
          type: "json",
          prompt: `Extract the deliverability test results from this mail-tester.com page.
            Return: score (number 0-10, the main score shown like "8.5/10"),
            spf_pass (boolean - whether SPF authentication passed),
            dkim_pass (boolean - whether DKIM authentication passed),
            dmarc_pass (boolean - whether DMARC authentication passed),
            blacklisted (boolean - whether the sending IP/domain is on any blacklist),
            summary (short text summary of main issues if any).
            If the page shows "Still waiting for your email" or similar, return null for score.`,
        },
      ],
      waitFor: 3000,
      onlyMainContent: true,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(`Firecrawl scrape failed: ${data.error || res.status}`);

  const json = data.data?.json || data.json || {};
  const markdown = data.data?.markdown || data.markdown || "";

  return { json, markdown };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlKey) throw new Error("FIRECRAWL_API_KEY not configured");

    const admin = createClient(supabaseUrl, serviceKey);

    const body = await req.json().catch(() => ({}));
    const { test_id, batch = false } = body;

    let tests: any[] = [];

    if (test_id) {
      const { data } = await admin
        .from("deliverability_tests")
        .select("id, result_url, sent_at")
        .eq("id", test_id)
        .single();
      if (data) tests = [data];
    } else if (batch) {
      // Find tests that were sent at least 90s ago and haven't been scraped
      const cutoff = new Date(Date.now() - 90 * 1000).toISOString();
      const { data } = await admin
        .from("deliverability_tests")
        .select("id, result_url, sent_at")
        .eq("send_status", "sent")
        .eq("scrape_status", "pending")
        .lte("sent_at", cutoff)
        .order("sent_at", { ascending: true })
        .limit(10);
      tests = data || [];
    }

    if (!tests.length) {
      return new Response(JSON.stringify({ success: true, scraped: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: any[] = [];

    for (const test of tests) {
      try {
        const { json, markdown } = await scrapeMailTesterResult(firecrawlKey, test.result_url);
        const hasScore = json.score !== null && json.score !== undefined;

        await admin
          .from("deliverability_tests")
          .update({
            scrape_status: hasScore ? "complete" : "waiting",
            score: hasScore ? Number(json.score) : null,
            spf_pass: json.spf_pass ?? null,
            dkim_pass: json.dkim_pass ?? null,
            dmarc_pass: json.dmarc_pass ?? null,
            blacklisted: json.blacklisted ?? null,
            raw_breakdown: { json, markdown_preview: markdown.slice(0, 5000) },
            scraped_at: hasScore ? new Date().toISOString() : null,
          })
          .eq("id", test.id);

        results.push({ test_id: test.id, score: json.score, status: hasScore ? "complete" : "waiting" });
      } catch (err: any) {
        console.error(`Scrape failed for test ${test.id}:`, err.message);
        await admin
          .from("deliverability_tests")
          .update({ scrape_status: "failed", scrape_error: err.message })
          .eq("id", test.id);
        results.push({ test_id: test.id, error: err.message });
      }
    }

    return new Response(JSON.stringify({ success: true, scraped: results.length, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("deliverability-score-scraper error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
