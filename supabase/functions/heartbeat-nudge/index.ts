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
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    // Find users inactive for 2+ days who have daily report schedule
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 2);
    const cutoffDate = threeDaysAgo.toISOString().split("T")[0];

    // Get all users with streaks that went cold
    const { data: coldStreaks, error: streakErr } = await supabase
      .from("engagement_streaks")
      .select("user_id, current_streak, last_active_date")
      .lt("last_active_date", cutoffDate);

    if (streakErr) throw streakErr;
    if (!coldStreaks || coldStreaks.length === 0) {
      return new Response(JSON.stringify({ message: "All users active", nudges_sent: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check for recent nudges to avoid spamming (max 1 nudge per 3 days)
    const nudgeCutoff = new Date(today);
    nudgeCutoff.setDate(nudgeCutoff.getDate() - 3);

    let nudgesSent = 0;
    const errors: string[] = [];

    for (const streak of coldStreaks) {
      try {
        // Check if nudge already sent recently
        const { data: recentNudges } = await supabase
          .from("nudge_notifications")
          .select("id")
          .eq("user_id", streak.user_id)
          .gte("sent_at", nudgeCutoff.toISOString())
          .limit(1);

        if (recentNudges && recentNudges.length > 0) continue;

        const daysSinceActive = Math.floor(
          (today.getTime() - new Date(streak.last_active_date).getTime()) / (1000 * 60 * 60 * 24)
        );

        // Get user's recent behavioral memory for personalized nudge
        const { data: recentMemory } = await supabase
          .from("behavioral_memory")
          .select("domain, type, value")
          .eq("user_id", streak.user_id)
          .order("captured_at", { ascending: false })
          .limit(5);

        const memoryContext = (recentMemory || [])
          .map(m => `${m.type}: ${m.value} (${m.domain})`)
          .join(", ");

        // Generate personalized nudge via AI
        const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
                content: `You are Glass AI, a friendly browsing companion. Generate a brief, warm re-engagement notification for a user who hasn't been active in ${daysSinceActive} days. Their previous streak was ${streak.current_streak} days. Recent activity context: ${memoryContext || "none available"}. Return JSON: {"title": "...", "body": "..."} — keep title under 60 chars and body under 160 chars. Be encouraging, not guilt-trippy.`
              },
              { role: "user", content: "Generate the nudge notification." }
            ],
          }),
        });

        if (!aiResp.ok) {
          errors.push(`User ${streak.user_id}: AI error ${aiResp.status}`);
          continue;
        }

        const aiData = await aiResp.json();
        const content = aiData.choices?.[0]?.message?.content || "";

        let parsed;
        try {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
        } catch {
          parsed = null;
        }

        if (!parsed) {
          parsed = {
            title: "We miss you! 👋",
            body: `Your ${streak.current_streak}-day streak is waiting. Come back and keep the momentum going!`
          };
        }

        await supabase.from("nudge_notifications").insert({
          user_id: streak.user_id,
          nudge_type: "re_engagement",
          title: parsed.title,
          body: parsed.body,
        });

        nudgesSent++;
      } catch (userErr) {
        errors.push(`User ${streak.user_id}: ${userErr instanceof Error ? userErr.message : "unknown"}`);
      }
    }

    return new Response(JSON.stringify({
      message: `Sent ${nudgesSent} nudges for ${coldStreaks.length} inactive users`,
      nudges_sent: nudgesSent,
      errors: errors.length > 0 ? errors : undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("heartbeat-nudge error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
