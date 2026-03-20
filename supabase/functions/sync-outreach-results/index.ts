import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Sync Outreach Results — VTB → Glass AI
 *
 * Periodically pulls email delivery events from VTB and syncs them
 * back to Glass AI's email_tracking and campaign_contacts tables.
 *
 * Syncs: open counts, click counts, bounce events, reply classifications.
 *
 * Called via pg_cron every 5 minutes.
 */
serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const VTB_SUPABASE_URL = Deno.env.get("VTB_SUPABASE_URL");
    const VTB_API_KEY = Deno.env.get("VTB_API_KEY");

    if (!VTB_SUPABASE_URL || !VTB_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "VTB not configured" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const glassDb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
    const vtbDb = createClient(VTB_SUPABASE_URL, VTB_API_KEY);

    // Parse optional lookback window from request body
    let lookbackHours = 2;
    if (req.method === "POST") {
      try {
        const body = await req.json();
        lookbackHours = body.lookback_hours || 2;
      } catch { /* use default */ }
    }

    const since = new Date(Date.now() - lookbackHours * 60 * 60 * 1000).toISOString();

    let synced = 0;
    let repliesFound = 0;
    let bouncesFound = 0;

    // ─── 1. Sync email tracking events (opens, clicks, bounces) ───
    //
    // Glass AI's campaign-runner stores message_id from VTB's send response.
    // We query VTB's email_tracking for events matching those message IDs.

    // Get recent Glass AI tracking records that have message_ids
    const { data: glassTracking } = await glassDb
      .from("email_tracking")
      .select("id, message_id, recipient_email, user_id, campaign_id, open_count, click_count, bounced_at, delivered_at")
      .not("message_id", "is", null)
      .gte("sent_at", since)
      .limit(500);

    if (glassTracking?.length) {
      const messageIds = glassTracking
        .map((t) => t.message_id)
        .filter(Boolean) as string[];

      if (messageIds.length > 0) {
        // Query VTB's email_tracking for these message IDs
        const { data: vtbEvents } = await vtbDb
          .from("email_tracking")
          .select("message_id, open_count, click_count, bounced_at, delivered_at, complained_at, opened_at, clicked_at")
          .in("message_id", messageIds);

        if (vtbEvents?.length) {
          const vtbEventMap = new Map(
            vtbEvents.map((e) => [e.message_id, e])
          );

          for (const glassRecord of glassTracking) {
            const vtbEvent = vtbEventMap.get(glassRecord.message_id);
            if (!vtbEvent) continue;

            // Check if there are updates to sync
            const updates: Record<string, unknown> = {};

            if ((vtbEvent.open_count || 0) > (glassRecord.open_count || 0)) {
              updates.open_count = vtbEvent.open_count;
              updates.opened_at = vtbEvent.opened_at;
            }
            if ((vtbEvent.click_count || 0) > (glassRecord.click_count || 0)) {
              updates.click_count = vtbEvent.click_count;
              updates.clicked_at = vtbEvent.clicked_at;
            }
            if (vtbEvent.bounced_at && !glassRecord.bounced_at) {
              updates.bounced_at = vtbEvent.bounced_at;
              bouncesFound++;
            }
            if (vtbEvent.delivered_at && !glassRecord.delivered_at) {
              updates.delivered_at = vtbEvent.delivered_at;
            }
            if (vtbEvent.complained_at) {
              updates.complained_at = vtbEvent.complained_at;
            }

            if (Object.keys(updates).length > 0) {
              await glassDb
                .from("email_tracking")
                .update(updates)
                .eq("id", glassRecord.id);
              synced++;
            }
          }
        }
      }
    }

    // ─── 2. Sync reply events → update campaign_contacts ───
    //
    // VTB's agent_inbox captures inbound replies with reply_category classification.
    // We look for recent replies to emails that originated from Glass AI campaigns.

    const { data: vtbReplies } = await vtbDb
      .from("agent_inbox")
      .select("from_email, reply_category, received_at, body_text, subject, original_send_id")
      .eq("direction", "inbound")
      .gte("received_at", since)
      .limit(200);

    if (vtbReplies?.length) {
      for (const reply of vtbReplies) {
        if (!reply.from_email) continue;

        const recipientEmail = reply.from_email.toLowerCase().trim();

        // Find matching campaign contacts in Glass AI
        const { data: matchingContacts } = await glassDb
          .from("campaign_contacts")
          .select("id, status, campaign_id, user_id, email, reply_classification")
          .eq("email", recipientEmail)
          .in("status", ["active", "pending"])
          .limit(5);

        if (!matchingContacts?.length) continue;

        for (const cc of matchingContacts) {
          // Skip if already classified
          if (cc.reply_classification) continue;

          const classification = reply.reply_category || "interested";
          const statusUpdate: Record<string, unknown> = {
            status: "replied",
            reply_classification: classification,
            last_contacted_at: reply.received_at,
            notes: `Reply received: ${classification}. Subject: ${reply.subject || "N/A"}`,
          };

          await glassDb
            .from("campaign_contacts")
            .update(statusUpdate)
            .eq("id", cc.id);

          // Update campaign reply count
          const { data: campaign } = await glassDb
            .from("email_campaigns")
            .select("emails_replied")
            .eq("id", cc.campaign_id)
            .single();

          if (campaign) {
            await glassDb
              .from("email_campaigns")
              .update({
                emails_replied: (campaign.emails_replied || 0) + 1,
              })
              .eq("id", cc.campaign_id);
          }

          // Log activity in CRM if contact exists
          const { data: crmContacts } = await glassDb
            .from("contacts")
            .select("id")
            .eq("email", recipientEmail)
            .limit(1);

          if (crmContacts?.length) {
            await glassDb.from("contact_activities").insert({
              user_id: cc.user_id,
              contact_id: crmContacts[0].id,
              activity_type: "reply_received",
              title: `Reply received: ${classification}`,
              description: `${recipientEmail} replied to outreach campaign. Classification: ${classification}.`,
              metadata: {
                campaign_id: cc.campaign_id,
                reply_category: classification,
                subject: reply.subject,
                preview: (reply.body_text || "").substring(0, 200),
              },
            });
          }

          repliesFound++;
        }
      }
    }

    // ─── 3. Sync bounce events → update campaign_contacts ───
    //
    // If an email bounced, mark the campaign contact as bounced
    // so future sends are skipped.

    if (bouncesFound > 0 && glassTracking?.length) {
      const bouncedEmails = glassTracking
        .filter((t) => {
          // Re-check — we just updated these
          return true; // We already tracked bounces above, but let's do a sweep
        });

      // Query for recently bounced records
      const { data: bouncedRecords } = await glassDb
        .from("email_tracking")
        .select("recipient_email, user_id")
        .not("bounced_at", "is", null)
        .gte("sent_at", since);

      if (bouncedRecords?.length) {
        for (const bounced of bouncedRecords) {
          await glassDb
            .from("campaign_contacts")
            .update({
              status: "bounced",
              notes: `Hard bounce detected — email undeliverable`,
            })
            .eq("email", bounced.recipient_email)
            .eq("user_id", bounced.user_id)
            .in("status", ["active", "pending"]);
        }
      }
    }

    console.log(`Outreach sync complete: ${synced} tracking updates, ${repliesFound} replies, ${bouncesFound} bounces`);

    return new Response(
      JSON.stringify({
        success: true,
        synced_tracking: synced,
        replies_found: repliesFound,
        bounces_found: bouncesFound,
        lookback_hours: lookbackHours,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("sync-outreach-results error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
