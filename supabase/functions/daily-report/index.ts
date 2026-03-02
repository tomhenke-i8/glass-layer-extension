import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { date, sessions } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const sessionsText = (sessions || []).map((s: any, i: number) =>
      `Session ${i + 1}: Goal="${s.goal}" on ${s.title} (${s.url}), ${s.completed_steps}/${s.total_steps} steps completed, result=${s.result}, tags=${(s.tags || []).join(', ')}`
    ).join('\n');

    const systemPrompt = `You are UniCoach's daily productivity analyst. Analyze the user's browsing sessions and produce an insightful daily report.

Your report should:
1. Summarize what sites and tasks were worked on
2. Identify repeated manual work or patterns
3. Suggest specific tools, automations, or AI agents that could help (not just UniCoach)
4. Be encouraging but honest about inefficiencies

Return valid JSON only.`;

    const userPrompt = `Date: ${date || new Date().toISOString().split('T')[0]}
Sessions today: ${(sessions || []).length}

${sessionsText || "No sessions recorded today."}

Return JSON:
{
  "summary": "<markdown summary of the day>",
  "suggestedAutomations": ["description of automation 1", ...],
  "suggestedTools": ["tool name: why it helps", ...],
  "metrics": { "totalSessions": N, "completionRate": "X%", "topSites": ["..."] }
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

    // Save report to DB
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    await supabase.from("daily_reports").insert({
      report_date: date || new Date().toISOString().split('T')[0],
      summary: parsed.summary,
      suggested_automations: parsed.suggestedAutomations,
      suggested_tools: parsed.suggestedTools,
      session_count: (sessions || []).length,
      raw_report: parsed,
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
