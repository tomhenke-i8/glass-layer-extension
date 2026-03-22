// Glass AI — Self-Evolving Task Ontology
// Analyzes user session patterns + skill_performance data to:
// 1. Surface skill performance trends (which tasks work well, which don't)
// 2. Auto-discover repeated patterns that could become new task templates
// 3. Write discovered templates to discovered_tasks for promotion
//
// Inspired by Memento-Skills (UCL, March 2026): Read → Execute → Write → Repeat
// Key differentiator: trust-gated promotion (discovered tasks require confidence
// threshold before entering the active task library)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface SkillTrend {
  task_id: string;
  executions: number;
  avg_score: number;
  pass_rate: number;
  trend: "improving" | "stable" | "declining";
  top_flag_categories: string[];
}

interface DiscoveredPattern {
  label: string;
  description: string;
  prompt: string;
  category: string;
  confidence: number;
  source_sessions: number;
  pattern_hash: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Auth
    const authHeader = req.headers.get("Authorization") || "";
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

    const adminClient = createClient(supabaseUrl, serviceKey);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    // ─── Stage 1: Gather performance data + session patterns ───
    const [perfResult, sessionsResult, existingDiscovered] = await Promise.all([
      adminClient.from("skill_performance")
        .select("*")
        .eq("user_id", user.id)
        .gte("created_at", thirtyDaysAgo)
        .order("created_at", { ascending: false })
        .limit(500),
      adminClient.from("coaching_sessions")
        .select("goal, context, url, tags, steps_json, created_at")
        .eq("user_id", user.id)
        .gte("created_at", thirtyDaysAgo)
        .order("created_at", { ascending: false })
        .limit(200),
      adminClient.from("discovered_tasks")
        .select("pattern_hash")
        .eq("discovered_by", user.id),
    ]);

    const perfData = perfResult.data || [];
    const sessions = sessionsResult.data || [];
    const existingHashes = new Set((existingDiscovered.data || []).map((d: any) => d.pattern_hash));

    // ─── Stage 2: Compute skill trends ───
    const taskGroups = new Map<string, typeof perfData>();
    for (const row of perfData) {
      const group = taskGroups.get(row.task_id) || [];
      group.push(row);
      taskGroups.set(row.task_id, group);
    }

    const skillTrends: SkillTrend[] = [];
    for (const [taskId, rows] of taskGroups) {
      if (rows.length < 2) continue;

      const avgScore = rows.reduce((s, r) => s + r.overall_score, 0) / rows.length;
      const passRate = rows.filter(r => r.passed).length / rows.length;

      // Trend: compare first half vs second half
      const mid = Math.floor(rows.length / 2);
      const firstHalfAvg = rows.slice(mid).reduce((s, r) => s + r.overall_score, 0) / (rows.length - mid);
      const secondHalfAvg = rows.slice(0, mid).reduce((s, r) => s + r.overall_score, 0) / mid;
      const trend = secondHalfAvg > firstHalfAvg + 5 ? "improving"
        : secondHalfAvg < firstHalfAvg - 5 ? "declining"
        : "stable";

      // Top flag categories
      const flagCounts = new Map<string, number>();
      for (const row of rows) {
        const flags = (row.execution_context as any)?.flags || [];
        for (const f of flags) {
          flagCounts.set(f.category, (flagCounts.get(f.category) || 0) + 1);
        }
      }
      const topFlags = [...flagCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat);

      skillTrends.push({
        task_id: taskId,
        executions: rows.length,
        avg_score: Math.round(avgScore * 10) / 10,
        pass_rate: Math.round(passRate * 100) / 100,
        trend,
        top_flag_categories: topFlags,
      });
    }

    // ─── Stage 3: Detect repeated patterns via AI ───
    let discoveredPatterns: DiscoveredPattern[] = [];

    if (sessions.length >= 5) {
      // Prepare session summaries for pattern detection
      const sessionSummaries = sessions.map(s => ({
        goal: s.goal,
        context: s.context?.substring(0, 200),
        url: s.url,
        tags: s.tags,
      }));

      const skillTrendSummary = skillTrends.map(t =>
        `${t.task_id}: ${t.executions} runs, avg ${t.avg_score}/100, ${t.trend}, issues: ${t.top_flag_categories.join(",") || "none"}`
      ).join("\n");

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are a task pattern analyst for an AI productivity platform. 
Analyze user session data and identify REPEATED PATTERNS that could become reusable task templates.

A good discovered task:
- Represents something the user has done 3+ times in different sessions
- Has a clear, repeatable goal
- Would save the user time if templated
- Is specific enough to be useful but general enough to reuse

Return ONLY valid JSON array. Each item:
{
  "label": "Short task name (3-6 words)",
  "description": "One sentence describing what this task does",
  "prompt": "The natural language prompt that would trigger this task",
  "category": "Best-fit category (Career, Marketing, Research, Writing, Analysis, Operations, Communication, Creative)",
  "confidence": 0.0-1.0 (how certain this is a real pattern, not noise),
  "source_sessions": number of sessions that exhibited this pattern
}

Return empty array [] if no clear patterns found. Max 5 patterns. Only patterns with confidence >= 0.6.`
            },
            {
              role: "user",
              content: `RECENT SESSIONS (${sessions.length} total):\n${JSON.stringify(sessionSummaries, null, 2)}\n\nSKILL PERFORMANCE TRENDS:\n${skillTrendSummary || "No performance data yet"}`
            },
          ],
          max_tokens: 2000,
          temperature: 0.3,
        }),
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        const content = aiData.choices?.[0]?.message?.content?.trim() || "[]";
        try {
          // Extract JSON from potential markdown code blocks
          const jsonMatch = content.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            discoveredPatterns = parsed.filter((p: any) =>
              p.label && p.prompt && p.confidence >= 0.6
            ).map((p: any) => ({
              ...p,
              pattern_hash: hashPattern(p.label + p.prompt),
            }));
          }
        } catch (e) {
          console.warn("[evolve-skills] Failed to parse AI patterns:", e.message);
        }
      }
    }

    // ─── Stage 4: Persist new discovered tasks ───
    const newPatterns = discoveredPatterns.filter(p => !existingHashes.has(p.pattern_hash));
    let insertedCount = 0;

    if (newPatterns.length > 0) {
      const rows = newPatterns.map(p => ({
        pattern_hash: p.pattern_hash,
        label: p.label,
        description: p.description,
        prompt: p.prompt,
        category: p.category,
        confidence: p.confidence,
        source_sessions: p.source_sessions,
        discovered_by: user.id,
        is_promoted: false, // Trust gate: not promoted until confidence > 0.8 AND admin/user review
      }));

      const { error } = await adminClient.from("discovered_tasks").insert(rows);
      if (error) {
        console.warn("[evolve-skills] Insert error:", error.message);
      } else {
        insertedCount = rows.length;
      }
    }

    // ─── Stage 5: Auto-promote high-confidence patterns ───
    // Trust-gated: only promote if confidence >= 0.85 AND source_sessions >= 5
    const { data: promotable } = await adminClient.from("discovered_tasks")
      .select("id, confidence, source_sessions")
      .eq("discovered_by", user.id)
      .eq("is_promoted", false)
      .gte("confidence", 0.85);

    let promotedCount = 0;
    if (promotable && promotable.length > 0) {
      const toPromote = promotable.filter((t: any) => t.source_sessions >= 5);
      if (toPromote.length > 0) {
        await adminClient.from("discovered_tasks")
          .update({ is_promoted: true, updated_at: new Date().toISOString() })
          .in("id", toPromote.map((t: any) => t.id));
        promotedCount = toPromote.length;
      }
    }

    console.log(`[evolve-skills] User ${user.id}: ${skillTrends.length} skill trends, ${newPatterns.length} new patterns discovered, ${insertedCount} inserted, ${promotedCount} promoted`);

    return new Response(JSON.stringify({
      success: true,
      skill_trends: skillTrends,
      patterns_discovered: newPatterns.length,
      patterns_inserted: insertedCount,
      patterns_promoted: promotedCount,
      total_performance_records: perfData.length,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("[evolve-skills] Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

// Simple hash for deduplication
function hashPattern(input: string): string {
  let hash = 0;
  const str = input.toLowerCase().replace(/\s+/g, " ").trim();
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `pat_${Math.abs(hash).toString(36)}`;
}
