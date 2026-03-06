import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(supabaseUrl, serviceKey);
    const today = new Date().toISOString().split("T")[0];

    // Get all users with daily report schedule
    const { data: prefs, error: prefsErr } = await supabase
      .from("user_preferences")
      .select("user_id")
      .eq("report_schedule", "daily");

    if (prefsErr) throw prefsErr;
    if (!prefs || prefs.length === 0) {
      return new Response(JSON.stringify({ message: "No users with daily reports", processed: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check which users already have a report for today
    const userIds = prefs.map(p => p.user_id);
    const { data: existingReports } = await supabase
      .from("daily_reports")
      .select("user_id")
      .eq("report_date", today)
      .in("user_id", userIds);

    const alreadyGenerated = new Set((existingReports || []).map(r => r.user_id));
    const pendingUsers = userIds.filter(id => !alreadyGenerated.has(id));

    if (pendingUsers.length === 0) {
      return new Response(JSON.stringify({ message: "All daily reports already generated", processed: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let processed = 0;
    const errors: string[] = [];

    for (const userId of pendingUsers) {
      try {
        // Get today's sessions for this user
        const { data: sessions } = await supabase
          .from("coaching_sessions")
          .select("*")
          .eq("user_id", userId)
          .gte("created_at", `${today}T00:00:00Z`)
          .lt("created_at", `${today}T23:59:59Z`)
          .order("created_at", { ascending: true });

        const sessionsText = (sessions || []).map((s: any, i: number) =>
          `Session ${i + 1}: Goal="${s.goal}" on ${s.title} (${s.url}), ${s.completed_steps || 0}/${s.total_steps || 0} steps completed, result=${s.result || "unknown"}, tags=${(s.tags || []).join(', ')}`
        ).join('\n');

        const systemPrompt = `You are Glass AI — a universal companion that makes every part of life easier. You analyze browsing sessions to help users across all dimensions of their digital life.

Your report should cover ALL of these dimensions where relevant:
1. **Activity Summary** — What sites and tasks were worked on today
2. **Time & Productivity** — Repeated manual work, inefficiencies, and how to streamline
3. **Money & Savings** — Shopping, price comparison, subscription audit suggestions
4. **Better Problem-Solving** — Better search strategies, communities, expert resources
5. **Consumer Tips** — Negotiation tactics, switching services, complaint escalation
6. **Health & Wellbeing** — Screen time patterns, breaks, healthier alternatives
7. **Learning & Growth** — Courses, tutorials, communities for topics explored
8. **Automation & Tools** — Specific tools, extensions, AI agents that could help
9. **App & Automation Opportunities** — Repetitive workflows that could be automated

Be warm, encouraging, and actionable. Return valid JSON only.`;

        const userPrompt = `Date: ${today}
Sessions today: ${(sessions || []).length}

${sessionsText || "No sessions recorded today."}

Return JSON:
{
  "summary": "<markdown summary>",
  "suggestedAutomations": ["..."],
  "suggestedTools": ["..."],
  "moneySavingTips": ["..."],
  "problemSolvingTips": ["..."],
  "metrics": { "totalSessions": N, "completionRate": "X%", "topSites": ["..."] }
}`;

        const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash-lite",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });

        if (!aiResp.ok) {
          errors.push(`User ${userId}: AI error ${aiResp.status}`);
          continue;
        }

        const aiData = await aiResp.json();
        const content = aiData.choices?.[0]?.message?.content || "";

        let parsed;
        try {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { summary: "Could not generate report.", suggestedAutomations: [], suggestedTools: [] };
        } catch {
          parsed = { summary: content, suggestedAutomations: [], suggestedTools: [] };
        }

        await supabase.from("daily_reports").insert({
          user_id: userId,
          report_date: today,
          summary: parsed.summary,
          suggested_automations: parsed.suggestedAutomations,
          suggested_tools: parsed.suggestedTools,
          session_count: (sessions || []).length,
          raw_report: parsed,
        });

        processed++;
      } catch (userErr) {
        errors.push(`User ${userId}: ${userErr instanceof Error ? userErr.message : "unknown"}`);
      }
    }

    return new Response(JSON.stringify({
      message: `Processed ${processed}/${pendingUsers.length} daily reports`,
      processed,
      errors: errors.length > 0 ? errors : undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("scheduled-daily-reports error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});