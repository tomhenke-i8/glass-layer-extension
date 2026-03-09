import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { date, sessions, scribe_events } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Extract user_id from JWT
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    let userId: string | null = null;
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      if (token !== anonKey) {
        const userClient = createClient(supabaseUrl, anonKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const { data: { user } } = await userClient.auth.getUser(token);
        userId = user?.id || null;
      }
    }

    if (!userId) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sessionsText = (sessions || []).map((s: any, i: number) =>
      `Session ${i + 1}: Goal="${s.goal}" on ${s.title} (${s.url}), ${s.completed_steps}/${s.total_steps} steps completed, result=${s.result}, tags=${(s.tags || []).join(', ')}`
    ).join('\n');

    // Summarize scribe observations (browsing activity from extension)
    const scribeObservations = (scribe_events || []);
    const domainCounts: Record<string, number> = {};
    const eventTypes: Record<string, number> = {};
    for (const evt of scribeObservations) {
      const payload = evt.payload || {};
      const domain = (() => { try { return new URL(payload.url || payload.domain || '').hostname; } catch { return payload.domain || 'unknown'; } })();
      domainCounts[domain] = (domainCounts[domain] || 0) + 1;
      const evtType = evt.event_type || payload.type || 'observation';
      eventTypes[evtType] = (eventTypes[evtType] || 0) + 1;
    }
    const topScribeDomains = Object.entries(domainCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const scribeText = scribeObservations.length > 0
      ? `\n\nBrowsing Activity (${scribeObservations.length} observations from passive monitoring):\nTop sites visited: ${topScribeDomains.map(([d, c]) => `${d} (${c}x)`).join(', ')}\nEvent types: ${Object.entries(eventTypes).map(([t, c]) => `${t} (${c})`).join(', ')}\nSample observations:\n${scribeObservations.slice(0, 15).map((e: any) => `- [${e.event_type}] ${e.payload?.summary || e.payload?.url || e.payload?.type || 'observation'} (${new Date(e.created_at).toLocaleTimeString()})`).join('\n')}`
      : '\n\nNo passive browsing observations captured today.';

    const totalActivity = (sessions || []).length + scribeObservations.length;

    const systemPrompt = `You are Glass AI — a universal companion that makes every part of life easier. You analyze browsing sessions AND passive browsing observations to help users across all dimensions of their digital life.

You receive two types of data:
- **Coaching Sessions**: Guided step-by-step tasks the user explicitly started
- **Browsing Observations**: Passive monitoring data from the Glass AI extension showing what sites the user visited and what they did

Your report should cover ALL of these dimensions where relevant:

1. **Activity Summary** — What sites and tasks were worked on today (from both sessions AND passive observations)
2. **Time & Productivity** — Repeated manual work, inefficiencies, time-wasters, and how to streamline
3. **Money & Savings** — If the user was shopping, comparing prices, paying bills, managing subscriptions, or dealing with finances: suggest ways to save money (cashback extensions, price trackers like Honey/CamelCamelCamel, better deals, subscription audits, etc.)
4. **Better Problem-Solving** — If the user was researching, troubleshooting, or trying to figure something out: suggest better search strategies, communities (Reddit, Stack Overflow, specialized forums), expert resources, or AI tools that could help them get answers faster
5. **Consumer Tips** — If the user was dealing with service providers (insurance, telecom, banking, utilities): suggest negotiation tactics, switching services, complaint escalation paths, consumer rights resources, or comparison tools
6. **Health & Wellbeing** — If patterns suggest excessive screen time, doom-scrolling, or stress-inducing browsing: gently suggest breaks, time-boxing, or healthier alternatives
7. **Learning & Growth** — If the user was learning or exploring new topics: suggest courses, tutorials, books, podcasts, or communities that could accelerate their learning
8. **Automation & Tools** — Specific tools, browser extensions, apps, AI agents, scripts, or services (not just Glass AI) that could help across ALL the above dimensions
9. **App & Automation Opportunities** — If you notice repetitive workflows, manual data entry between sites, or patterns that could be automated: flag them as potential app development or automation opportunities

Be warm, encouraging, and actionable. Think of yourself as a trusted companion who makes things easier — not a lecturer. Offer practical, specific suggestions.

Return valid JSON only.`;

    const userPrompt = `Date: ${date || new Date().toISOString().split('T')[0]}
Coaching sessions today: ${(sessions || []).length}
Browsing observations today: ${scribeObservations.length}
Total activity signals: ${totalActivity}

${sessionsText || "No guided coaching sessions today."}
${scribeText}

Return JSON:
{
  "summary": "<markdown summary of the day — cover activity, patterns, and insights across productivity, money, problem-solving, and wellbeing>",
  "suggestedAutomations": ["specific automation idea 1", ...],
  "suggestedTools": ["tool/service name: how it helps and why", ...],
  "moneySavingTips": ["specific money-saving suggestion based on their browsing", ...],
  "problemSolvingTips": ["better approach to a problem they were working on", ...],
  "metrics": { "totalSessions": N, "totalObservations": N, "completionRate": "X%", "topSites": ["..."] }
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limited." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    let parsed;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { summary: "Could not generate report.", suggestedAutomations: [], suggestedTools: [] };
    } catch {
      parsed = { summary: content, suggestedAutomations: [], suggestedTools: [] };
    }

    // Save report to DB with user_id
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    const reportDate = date || new Date().toISOString().split('T')[0];

    await supabase.from("daily_reports").insert({
      user_id: userId,
      report_date: reportDate,
      summary: parsed.summary,
      suggested_automations: parsed.suggestedAutomations,
      suggested_tools: parsed.suggestedTools,
      session_count: totalActivity,
      raw_report: parsed,
    });

    // --- Save insights back to Second Brain ---
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(); // 90-day retention
    const insightEntries: any[] = [];

    // Save each automation suggestion
    for (const item of (parsed.suggestedAutomations || [])) {
      insightEntries.push({
        user_id: userId,
        type: "report_insight",
        value: item,
        label: "Suggested Automation",
        domain: "daily-report",
        source_title: `Daily Report — ${reportDate}`,
        source_url: `glassai://reports/${reportDate}`,
        embedding_text: `Automation suggestion: ${item}`,
        expires_at: expiresAt,
      });
    }

    // Save each tool suggestion
    for (const item of (parsed.suggestedTools || [])) {
      insightEntries.push({
        user_id: userId,
        type: "report_insight",
        value: item,
        label: "Suggested Tool",
        domain: "daily-report",
        source_title: `Daily Report — ${reportDate}`,
        source_url: `glassai://reports/${reportDate}`,
        embedding_text: `Tool recommendation: ${item}`,
        expires_at: expiresAt,
      });
    }

    // Save money-saving and problem-solving tips
    for (const item of (parsed.moneySavingTips || [])) {
      insightEntries.push({
        user_id: userId,
        type: "report_insight",
        value: item,
        label: "Money-Saving Tip",
        domain: "daily-report",
        source_title: `Daily Report — ${reportDate}`,
        source_url: `glassai://reports/${reportDate}`,
        embedding_text: `Money-saving tip: ${item}`,
        expires_at: expiresAt,
      });
    }

    for (const item of (parsed.problemSolvingTips || [])) {
      insightEntries.push({
        user_id: userId,
        type: "report_insight",
        value: item,
        label: "Problem-Solving Tip",
        domain: "daily-report",
        source_title: `Daily Report — ${reportDate}`,
        source_url: `glassai://reports/${reportDate}`,
        embedding_text: `Problem-solving strategy: ${item}`,
        expires_at: expiresAt,
      });
    }

    // Batch insert into behavioral_memory
    if (insightEntries.length > 0) {
      await supabase.from("behavioral_memory").insert(insightEntries);
    }

    // Cross-post summary to shared_memory bridge for ecosystem visibility
    await supabase.from("shared_memory").insert({
      user_id: userId,
      source_product: "glassai-reports",
      event_type: "daily_synthesis",
      payload: {
        report_date: reportDate,
        summary: parsed.summary,
        automation_count: (parsed.suggestedAutomations || []).length,
        tool_count: (parsed.suggestedTools || []).length,
        tip_count: (parsed.moneySavingTips || []).length + (parsed.problemSolvingTips || []).length,
        top_sites: parsed.metrics?.topSites || [],
        total_activity: totalActivity,
      },
      metadata: { generated_at: new Date().toISOString() },
    });

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("daily-report error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
