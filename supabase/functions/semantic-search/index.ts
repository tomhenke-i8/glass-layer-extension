import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    // Auth
    const authHeader = req.headers.get("authorization") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { query, limit = 20 } = await req.json();
    if (!query || typeof query !== "string") {
      return new Response(JSON.stringify({ error: "Query required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 1: Use AI to interpret the natural language query into search filters
    if (!LOVABLE_API_KEY) {
      // Fallback: basic text search without AI
      return await basicSearch(supabase, user.id, query, limit);
    }

    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "system",
              content: `You interpret natural language queries about a user's digital memory. Given a query, extract search parameters.

Types available: email, phone, name, company, address, formvalue, vin, ein, mrn, routing, course, case_number, order, policy, otp, reference, apikey

Return JSON only:
{
  "keywords": ["word1", "word2"],
  "types": ["email", "name"],
  "domains": [],
  "timeframe": "recent|week|month|all",
  "intent": "brief description of what user wants"
}

Examples:
- "What was that confirmation number from Delta?" → {"keywords":["delta","confirmation"],"types":["reference","order"],"domains":["delta.com"],"timeframe":"recent","intent":"find a confirmation/reference number from Delta"}
- "What's John's email?" → {"keywords":["john"],"types":["email","name"],"domains":[],"timeframe":"all","intent":"find email associated with someone named John"}`,
            },
            { role: "user", content: query },
          ],
          temperature: 0.1,
        }),
      }
    );

    let searchParams: any = { keywords: query.split(/\s+/), types: [], domains: [], timeframe: "all" };

    if (aiResponse.ok) {
      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content || "";
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) searchParams = JSON.parse(jsonMatch[0]);
      } catch { /* use defaults */ }
    }

    // Step 2: Query behavioral_memory with interpreted params
    let dbQuery = supabase
      .from("behavioral_memory")
      .select("*")
      .eq("user_id", user.id)
      .gt("expires_at", new Date().toISOString())
      .order("captured_at", { ascending: false })
      .limit(Math.min(limit, 100));

    // Filter by types if specified
    if (searchParams.types?.length > 0) {
      dbQuery = dbQuery.in("type", searchParams.types);
    }

    // Filter by domain if specified
    if (searchParams.domains?.length > 0 && searchParams.domains[0]) {
      const domainFilter = searchParams.domains.map((d: string) => `domain.ilike.%${d}%`).join(",");
      dbQuery = dbQuery.or(domainFilter);
    }

    // Timeframe filter
    if (searchParams.timeframe === "recent") {
      dbQuery = dbQuery.gte("captured_at", new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString());
    } else if (searchParams.timeframe === "week") {
      dbQuery = dbQuery.gte("captured_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());
    } else if (searchParams.timeframe === "month") {
      dbQuery = dbQuery.gte("captured_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());
    }

    const { data, error } = await dbQuery;
    if (error) throw error;

    // Step 2b: Also query memory_summaries for long-term historical data
    let summaryResults: any[] = [];
    try {
      let summaryQuery = supabase
        .from("memory_summaries")
        .select("*")
        .eq("user_id", user.id)
        .order("summary_month", { ascending: false })
        .limit(24); // Up to 2 years of monthly summaries

      if (searchParams.domains?.length > 0 && searchParams.domains[0]) {
        const domainFilter = searchParams.domains.map((d: string) => `domain.ilike.%${d}%`).join(",");
        summaryQuery = summaryQuery.or(domainFilter);
      }

      const { data: summaries } = await summaryQuery;
      if (summaries?.length) {
        summaryResults = summaries.map((s: any) => ({
          id: s.id,
          type: "_summary",
          value: s.pattern_summary || `${s.domain}: ${s.visit_count} visits`,
          domain: s.domain,
          label: `Monthly summary (${s.summary_month})`,
          captured_at: s.created_at,
          source_title: `${s.domain} — ${s.visit_count} visits, ${s.raw_row_count} data points`,
          embedding_text: `${s.pattern_summary || ""} ${s.domain} ${JSON.stringify(s.key_entities)}`,
          _is_summary: true,
          _raw_row_count: s.raw_row_count,
          _visit_count: s.visit_count,
          _key_entities: s.key_entities,
          _data_types: s.data_types_captured,
        }));
      }
    } catch { /* summaries query failed — non-critical */ }

    // Step 3: Score and rank ALL results by keyword relevance
    const keywords = (searchParams.keywords || []).map((k: string) => k.toLowerCase());
    const allRows = [...(data || []), ...summaryResults];
    const scored = allRows.map((row: any) => {
      let score = 0;
      const embeddingText = (row.embedding_text || "").toLowerCase();
      const searchable = embeddingText || `${row.value} ${row.label || ""} ${row.domain || ""} ${row.source_title || ""} ${row.field_name || ""}`.toLowerCase();
      for (const kw of keywords) {
        if (kw.length < 2) continue;
        if (searchable.includes(kw)) score += 10;
        if ((row.value || "").toLowerCase().includes(kw)) score += 5;
        if (embeddingText.includes(kw)) score += 3;
      }
      // Recency bonus (summaries get lower recency bonus)
      if (row._is_summary) {
        score += 2; // Base bonus for historical context
      } else {
        const ageHours = (Date.now() - new Date(row.captured_at).getTime()) / 3600000;
        if (ageHours < 1) score += 5;
        else if (ageHours < 24) score += 3;
        else if (ageHours < 168) score += 1;
      }
      return { ...row, _score: score };
    });

    const results = scored
      .filter((r: any) => r._score > 0 || keywords.length === 0)
      .sort((a: any, b: any) => b._score - a._score)
      .slice(0, limit);

    // Step 4: Generate a natural language summary using AI
    let summary = "";
    if (results.length > 0 && LOVABLE_API_KEY) {
      try {
        const summaryResp = await fetch(
          "https://ai.gateway.lovable.dev/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash-lite",
              messages: [
                {
                  role: "system",
                  content: "Given search results from a user's digital memory, write a brief 1-2 sentence summary of what was found. Be direct and helpful. Include the most relevant value(s) in your answer.",
                },
                {
                  role: "user",
                  content: `Query: "${query}"\n\nResults (${results.length}):\n${results.slice(0, 10).map((r: any) => `- ${r.type}: "${r.value}" from ${r.domain || "unknown"} (${r.label || ""})`).join("\n")}`,
                },
              ],
              temperature: 0.2,
            }),
          }
        );
        if (summaryResp.ok) {
          const sd = await summaryResp.json();
          summary = sd.choices?.[0]?.message?.content || "";
        }
      } catch { /* no summary */ }
    } else if (results.length === 0) {
      summary = `No memories found matching "${query}". Try broader terms or check that the Second Brain is enabled.`;
    }

    return new Response(
      JSON.stringify({
        results: results.map(({ _score, ...r }: any) => r),
        summary,
        interpretation: searchParams,
        total: results.length,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("semantic-search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function basicSearch(supabase: any, userId: string, query: string, limit: number) {
  const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 1);

  const { data, error } = await supabase
    .from("behavioral_memory")
    .select("*")
    .eq("user_id", userId)
    .gt("expires_at", new Date().toISOString())
    .order("captured_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  const scored = (data || []).map((row: any) => {
    let score = 0;
    const searchable = `${row.value} ${row.label || ""} ${row.domain || ""}`.toLowerCase();
    for (const kw of keywords) {
      if (searchable.includes(kw)) score += 10;
    }
    return { ...row, _score: score };
  });

  const results = scored.filter((r: any) => r._score > 0).sort((a: any, b: any) => b._score - a._score).slice(0, limit);

  return new Response(
    JSON.stringify({ results, summary: "", total: results.length }),
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
        "Content-Type": "application/json",
      },
    }
  );
}
