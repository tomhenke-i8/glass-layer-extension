/**
 * Weekly Synthesis Report
 * 
 * Generates and (optionally) emails a weekly summary to brokers:
 * - Emails sent / opened / clicked
 * - Meetings booked
 * - Prospects added
 * - Campaign performance highlights
 * 
 * Triggered via cron or manual invoke.
 */
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekAgoISO = weekAgo.toISOString();
    const reportDate = now.toISOString().split("T")[0];

    // Optional: target a specific user via body
    let targetUserId: string | null = null;
    try {
      const body = await req.json();
      targetUserId = body?.user_id || null;
    } catch { /* no body */ }

    // Get users who have email_tracking or bookings activity
    let userIds: string[] = [];

    if (targetUserId) {
      userIds = [targetUserId];
    } else {
      const { data: activeUsers } = await supabase
        .from("email_tracking")
        .select("user_id")
        .gte("sent_at", weekAgoISO);

      const ids = new Set((activeUsers || []).map((u: any) => u.user_id));

      const { data: bookingUsers } = await supabase
        .from("bookings")
        .select("user_id")
        .gte("created_at", weekAgoISO);

      (bookingUsers || []).forEach((b: any) => ids.add(b.user_id));
      userIds = [...ids];
    }

    console.log(`[WEEKLY-SYNTHESIS] Processing ${userIds.length} users`);

    const reports = [];

    for (const userId of userIds) {
      // Email metrics
      const { data: tracking } = await supabase
        .from("email_tracking")
        .select("sent_at, opened_at, clicked_at, bounced_at")
        .eq("user_id", userId)
        .gte("sent_at", weekAgoISO);

      const emails = tracking || [];
      const sent = emails.length;
      const opened = emails.filter((t: any) => t.opened_at).length;
      const clicked = emails.filter((t: any) => t.clicked_at).length;
      const bounced = emails.filter((t: any) => t.bounced_at).length;
      const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;

      // Bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id")
        .eq("user_id", userId)
        .gte("created_at", weekAgoISO);

      const meetingsBooked = bookings?.length || 0;

      // Contacts added
      const { data: newContacts } = await supabase
        .from("contacts")
        .select("id")
        .eq("user_id", userId)
        .gte("created_at", weekAgoISO);

      const prospectsAdded = newContacts?.length || 0;

      // Campaigns launched
      const { data: campaigns } = await supabase
        .from("email_campaigns")
        .select("id, name, emails_sent")
        .eq("user_id", userId)
        .gte("created_at", weekAgoISO);

      const summary = [
        `📧 ${sent} emails sent (${openRate}% open rate)`,
        `📅 ${meetingsBooked} meetings booked`,
        `👤 ${prospectsAdded} new prospects added`,
        `🚀 ${campaigns?.length || 0} campaigns launched`,
        bounced > 0 ? `⚠️ ${bounced} bounced emails` : null,
      ].filter(Boolean).join("\n");

      // Store report
      const { error } = await supabase.from("daily_reports").insert({
        user_id: userId,
        report_date: reportDate,
        summary,
        session_count: sent + meetingsBooked,
        raw_report: {
          type: "weekly_synthesis",
          period_start: weekAgoISO,
          period_end: now.toISOString(),
          metrics: { sent, opened, clicked, bounced, openRate, meetingsBooked, prospectsAdded },
          campaigns: campaigns || [],
        },
      });

      if (error) {
        console.error(`[WEEKLY-SYNTHESIS] Error for ${userId}:`, error.message);
      } else {
        reports.push({ userId, sent, openRate, meetingsBooked, prospectsAdded });
      }
    }

    return new Response(
      JSON.stringify({ success: true, processed: reports.length, reports }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[WEEKLY-SYNTHESIS] ERROR:", msg);
    return new Response(
      JSON.stringify({ error: msg }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
