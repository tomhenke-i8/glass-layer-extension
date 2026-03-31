import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const supabase = createClient(supabaseUrl, serviceKey);

    // Find all expired rows (expires_at < now)
    const { data: expired, error: fetchErr } = await supabase
      .from("behavioral_memory")
      .select("*")
      .lt("expires_at", new Date().toISOString())
      .order("captured_at", { ascending: false })
      .limit(5000);

    if (fetchErr) throw fetchErr;
    if (!expired || expired.length === 0) {
      return new Response(JSON.stringify({ message: "No expired rows to summarize", summarized: 0, purged: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`[summarize-memory] Found ${expired.length} expired rows to process`);

    // Group by user_id + domain + month
    const groups: Record<string, typeof expired> = {};
    for (const row of expired) {
      const month = row.captured_at.substring(0, 7); // "2026-02"
      const domain = row.domain || "unknown";
      const key = `${row.user_id}|${month}|${domain}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(row);
    }

    let summarizedCount = 0;
    let purgedCount = 0;

    for (const [key, rows] of Object.entries(groups)) {
      const [userId, monthStr, domain] = key.split("|");
      const summaryMonth = `${monthStr}-01`; // first of month as date

      // Aggregate data types
      const typeCounts: Record<string, number> = {};
      const entities: Array<{ type: string; value: string; label: string }> = [];
      const seenEntities = new Set<string>();

      for (const row of rows) {
        typeCounts[row.type] = (typeCounts[row.type] || 0) + 1;
        
        // Deduplicate key entities (names, emails, companies)
        if (["name", "email", "company", "phone"].includes(row.type)) {
          const entityKey = `${row.type}:${row.value}`;
          if (!seenEntities.has(entityKey)) {
            seenEntities.add(entityKey);
            entities.push({ type: row.type, value: row.value, label: row.label || "" });
          }
        }
      }

      // Generate AI pattern summary if available
      let patternSummary = `${rows.length} observations across ${Object.keys(typeCounts).length} data types. `;
      patternSummary += Object.entries(typeCounts).map(([t, c]) => `${t}: ${c}`).join(", ");

      if (lovableKey && rows.length >= 5) {
        try {
          const prompt = `Summarize this user's activity on ${domain} during ${monthStr} in 2-3 sentences. Focus on patterns, key interactions, and notable data points. Be concise and useful.

Data types captured: ${JSON.stringify(typeCounts)}
Key entities: ${JSON.stringify(entities.slice(0, 20))}
Total observations: ${rows.length}
Sample values: ${rows.slice(0, 10).map(r => `${r.type}: "${r.value}" (${r.label || "no label"})`).join("; ")}`;

          const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${lovableKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash-lite",
              messages: [
                { role: "system", content: "You summarize digital activity patterns concisely. No PII in summaries — use categories and counts, not raw values." },
                { role: "user", content: prompt },
              ],
            }),
          });

          if (aiResp.ok) {
            const aiData = await aiResp.json();
            const aiSummary = aiData.choices?.[0]?.message?.content;
            if (aiSummary) patternSummary = aiSummary;
          }
        } catch (e) {
          console.warn("[summarize-memory] AI summary failed, using fallback:", e);
        }
      }

      // Upsert summary row
      const { error: upsertErr } = await supabase
        .from("memory_summaries")
        .upsert({
          user_id: userId,
          summary_month: summaryMonth,
          domain,
          visit_count: rows.length,
          data_types_captured: typeCounts,
          key_entities: entities.slice(0, 50), // cap at 50 entities
          pattern_summary: patternSummary,
          raw_row_count: rows.length,
        }, {
          onConflict: "user_id,summary_month,domain",
        });

      if (upsertErr) {
        console.error(`[summarize-memory] Failed to upsert summary for ${key}:`, upsertErr);
        continue;
      }

      summarizedCount++;

      // Delete the expired rows
      const rowIds = rows.map(r => r.id);
      // Delete in batches of 100
      for (let i = 0; i < rowIds.length; i += 100) {
        const batch = rowIds.slice(i, i + 100);
        const { error: delErr } = await supabase
          .from("behavioral_memory")
          .delete()
          .in("id", batch);
        
        if (delErr) {
          console.error(`[summarize-memory] Failed to delete batch:`, delErr);
        } else {
          purgedCount += batch.length;
        }
      }
    }

    console.log(`[summarize-memory] Summarized ${summarizedCount} groups, purged ${purgedCount} rows`);

    return new Response(JSON.stringify({
      message: "Summarize and purge complete",
      summarized: summarizedCount,
      purged: purgedCount,
      groups: Object.keys(groups).length,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[summarize-memory] Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
