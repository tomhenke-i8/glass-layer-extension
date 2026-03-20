import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─── Tier limits ───
const TIER_LIMITS: Record<string, { daily_emails: number; campaigns: number }> = {
  starter: { daily_emails: 0, campaigns: 0 },
  pro: { daily_emails: 50, campaigns: 3 },
  power: { daily_emails: 200, campaigns: 10 },
};

// ─── US timezone mapping ───
const STATE_TO_TZ: Record<string, string> = {
  CT:"America/New_York",DE:"America/New_York",FL:"America/New_York",GA:"America/New_York",
  IN:"America/New_York",KY:"America/New_York",ME:"America/New_York",MD:"America/New_York",
  MA:"America/New_York",MI:"America/New_York",NH:"America/New_York",NJ:"America/New_York",
  NY:"America/New_York",NC:"America/New_York",OH:"America/New_York",PA:"America/New_York",
  RI:"America/New_York",SC:"America/New_York",VT:"America/New_York",VA:"America/New_York",
  WV:"America/New_York",DC:"America/New_York",
  AL:"America/Chicago",AR:"America/Chicago",IL:"America/Chicago",IA:"America/Chicago",
  KS:"America/Chicago",LA:"America/Chicago",MN:"America/Chicago",MS:"America/Chicago",
  MO:"America/Chicago",NE:"America/Chicago",ND:"America/Chicago",OK:"America/Chicago",
  SD:"America/Chicago",TN:"America/Chicago",TX:"America/Chicago",WI:"America/Chicago",
  AZ:"America/Denver",CO:"America/Denver",ID:"America/Denver",MT:"America/Denver",
  NM:"America/Denver",UT:"America/Denver",WY:"America/Denver",
  CA:"America/Los_Angeles",NV:"America/Los_Angeles",OR:"America/Los_Angeles",
  WA:"America/Los_Angeles",
  AK:"America/Anchorage",HI:"Pacific/Honolulu",
};

function getContactTimezone(location: string | null): string {
  if (!location) return "America/New_York";
  const upper = location.toUpperCase().trim();
  const parts = upper.split(/[,\s]+/).filter(Boolean);
  for (const part of parts.reverse()) {
    if (STATE_TO_TZ[part]) return STATE_TO_TZ[part];
  }
  if (/CALIFORNIA|LOS ANGELES|SAN FRANCISCO/.test(upper)) return "America/Los_Angeles";
  if (/TEXAS|HOUSTON|DALLAS|AUSTIN/.test(upper)) return "America/Chicago";
  if (/ILLINOIS|CHICAGO/.test(upper)) return "America/Chicago";
  if (/COLORADO|DENVER/.test(upper)) return "America/Denver";
  if (/NEW YORK|MANHATTAN/.test(upper)) return "America/New_York";
  if (/FLORIDA|MIAMI/.test(upper)) return "America/New_York";
  return "America/New_York";
}

function isInSendWindow(timezone: string): boolean {
  const now = new Date();
  const localTime = new Date(now.toLocaleString("en-US", { timeZone: timezone }));
  const hours = localTime.getHours();
  const minutes = localTime.getMinutes();
  const dayOfWeek = localTime.getDay();
  const timeInMinutes = hours * 60 + minutes;
  if (dayOfWeek === 0 || dayOfWeek === 6) return false;
  if (dayOfWeek === 1 && timeInMinutes < 600) return false;
  if (dayOfWeek === 5 && timeInMinutes >= 960) return false;
  return timeInMinutes >= 510 && timeInMinutes < 960;
}

// Compliance: suppress government/education domains
const SUPPRESSED_TLDS = [".gov", ".mil", ".edu"];
function isComplianceSuppressed(email: string): string | null {
  const domain = email.split("@")[1]?.toLowerCase() || "";
  for (const tld of SUPPRESSED_TLDS) {
    if (domain.endsWith(tld)) return `Suppressed: ${tld} domain`;
  }
  return null;
}

function renderTemplate(template: string, variables: Record<string, string>): string {
  const withSpintax = template.replace(/\{([^{}]*\|[^{}]*)\}/g, (_, options) => {
    const choices = options.split("|");
    return choices[Math.floor(Math.random() * choices.length)];
  });
  return withSpintax.replace(/\{(\w+)\}/g, (_, key) => variables[key] || `{${key}}`);
}

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = req.method === "POST" ? await req.json() : {};
    const {
      campaign_id,
      dry_run = false,
      batch_size = 50,
      user_id,
      cron_mode = false,
    } = body;

    // ─── Cron mode: iterate all users with active campaigns ───
    if (cron_mode || !user_id) {
      const { data: activeUserCampaigns, error: cronErr } = await supabase
        .from("email_campaigns")
        .select("user_id")
        .eq("status", "active");

      if (cronErr) throw new Error(`Cron mode failed: ${cronErr.message}`);

      // Deduplicate user_ids
      const uniqueUserIds = [...new Set((activeUserCampaigns || []).map(c => c.user_id))];

      if (!uniqueUserIds.length) {
        return jsonResponse({ success: true, cron_mode: true, message: "No active campaigns", users_processed: 0 });
      }

      const cronResults: Array<{ user_id: string; result: unknown }> = [];

      for (const uid of uniqueUserIds) {
        try {
          const perUserResp = await fetch(`${supabaseUrl}/functions/v1/campaign-runner`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({ user_id: uid, dry_run, batch_size }),
          });
          const perUserResult = await perUserResp.json();
          cronResults.push({ user_id: uid, result: perUserResult });
        } catch (e: any) {
          cronResults.push({ user_id: uid, result: { success: false, error: e.message } });
        }
      }

      return jsonResponse({
        success: true,
        cron_mode: true,
        users_processed: uniqueUserIds.length,
        results: cronResults,
      });
    }

    if (!user_id) throw new Error("user_id required");

    // ─── Tier gating ───
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("plan")
      .eq("user_id", user_id)
      .maybeSingle();

    const plan = sub?.plan || "starter";
    const limits = TIER_LIMITS[plan] || TIER_LIMITS.starter;
    if (limits.daily_emails === 0) {
      return jsonResponse({ success: false, error: "Email campaigns require Pro tier or higher" }, 403);
    }

    // ─── Get campaigns ───
    let campaignQuery = supabase
      .from("email_campaigns")
      .select("*")
      .eq("user_id", user_id)
      .eq("status", "active");
    if (campaign_id) campaignQuery = campaignQuery.eq("id", campaign_id);

    const { data: campaigns, error: campErr } = await campaignQuery;
    if (campErr) throw new Error(`Failed to fetch campaigns: ${campErr.message}`);
    if (!campaigns?.length) {
      return jsonResponse({ success: true, message: "No active campaigns", sent: 0 });
    }

    // ─── Load promoted mailboxes ───
    const { data: mailboxes } = await supabase
      .from("email_identities")
      .select("*")
      .eq("user_id", user_id)
      .eq("warming_status", "promoted")
      .order("total_sends", { ascending: true });

    if (!mailboxes?.length) {
      return jsonResponse({ success: false, error: "No promoted mailboxes available. Domain may still be warming up." });
    }

    // Count today's sends per mailbox
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const { data: todayTracking } = await supabase
      .from("email_tracking")
      .select("from_email")
      .eq("user_id", user_id)
      .gte("sent_at", todayStart.toISOString());

    const sendCountByMailbox: Record<string, number> = {};
    for (const t of todayTracking || []) {
      if (t.from_email) sendCountByMailbox[t.from_email] = (sendCountByMailbox[t.from_email] || 0) + 1;
    }

    // Check global daily limit
    const totalTodaySends = Object.values(sendCountByMailbox).reduce((a, b) => a + b, 0);
    if (totalTodaySends >= limits.daily_emails) {
      return jsonResponse({ success: false, error: `Daily email limit reached (${limits.daily_emails}/day on ${plan} plan)` });
    }

    const effectiveBatchSize = Math.min(batch_size, limits.daily_emails - totalTodaySends);
    let totalSent = 0;
    let totalSkipped = 0;
    const results: Array<{ campaign: string; sent: number; skipped: number; errors: string[] }> = [];
    let mailboxIndex = 0;

    // ─── Unsubscribe list ───
    const { data: unsubs } = await supabase
      .from("email_unsubscribes")
      .select("email")
      .eq("user_id", user_id);
    const unsubSet = new Set((unsubs || []).map(u => u.email.toLowerCase()));

    for (const campaign of campaigns) {
      if (totalSent >= effectiveBatchSize) break;

      const steps = campaign.steps as any[];
      if (!steps?.length) {
        results.push({ campaign: campaign.name, sent: 0, skipped: 0, errors: ["No steps configured"] });
        continue;
      }

      // Get contacts ready for next action
      const { data: readyContacts, error: contactErr } = await supabase
        .from("campaign_contacts")
        .select("*")
        .eq("campaign_id", campaign.id)
        .in("status", ["pending", "active"])
        .or(`next_action_at.is.null,next_action_at.lte.${new Date().toISOString()}`)
        .order("priority", { ascending: true })
        .limit(effectiveBatchSize - totalSent);

      if (contactErr || !readyContacts?.length) {
        results.push({ campaign: campaign.name, sent: 0, skipped: 0, errors: contactErr ? [contactErr.message] : ["No contacts ready"] });
        continue;
      }

      let campaignSent = 0;
      let campaignSkipped = 0;
      const campaignErrors: string[] = [];

      for (const cc of readyContacts) {
        if (totalSent >= effectiveBatchSize) break;
        if (!cc.email) { campaignSkipped++; continue; }

        // Unsubscribe check
        if (unsubSet.has(cc.email.toLowerCase())) {
          await supabase.from("campaign_contacts").update({ status: "unsubscribed" }).eq("id", cc.id);
          campaignSkipped++;
          continue;
        }

        // Compliance check
        const suppressReason = isComplianceSuppressed(cc.email);
        if (suppressReason) {
          await supabase.from("campaign_contacts").update({ status: "suppressed", notes: suppressReason }).eq("id", cc.id);
          campaignSkipped++;
          continue;
        }

        // Duplicate guard: skip if emailed today
        const { count: todayContactSends } = await supabase
          .from("email_tracking")
          .select("id", { count: "exact", head: true })
          .eq("recipient_email", cc.email)
          .eq("user_id", user_id)
          .gte("sent_at", todayStart.toISOString());
        if ((todayContactSends || 0) > 0) { campaignSkipped++; continue; }

        // Sunset: 3+ sends, 0 opens → archive
        const { count: totalOutbound } = await supabase
          .from("email_tracking")
          .select("id", { count: "exact", head: true })
          .eq("recipient_email", cc.email)
          .eq("user_id", user_id);
        const { count: totalOpens } = await supabase
          .from("email_tracking")
          .select("id", { count: "exact", head: true })
          .eq("recipient_email", cc.email)
          .eq("user_id", user_id)
          .gt("open_count", 0);
        if ((totalOutbound || 0) >= 3 && (totalOpens || 0) === 0) {
          await supabase.from("campaign_contacts").update({
            status: "sunset",
            notes: `Auto-archived: ${totalOutbound} sends, 0 opens`,
          }).eq("id", cc.id);
          campaignSkipped++;
          continue;
        }

        // Timezone check
        const contactTz = getContactTimezone(cc.location);
        if (!isInSendWindow(contactTz)) { campaignSkipped++; continue; }

        // Determine current step
        const currentStepNum = parseInt(cc.current_step?.replace(/\D/g, "") || "0") || 0;
        const nextStepNum = currentStepNum === 0 ? 1 : currentStepNum + 1;
        let step = steps.find((s: any) => s.step === nextStepNum);

        // Sequence branching based on opens
        if (step && currentStepNum > 0) {
          const { data: prevTracking } = await supabase
            .from("email_tracking")
            .select("open_count, click_count")
            .eq("recipient_email", cc.email)
            .eq("user_id", user_id)
            .order("sent_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          const opened = (prevTracking?.open_count || 0) > 0;
          const clicked = (prevTracking?.click_count || 0) > 0;

          if (clicked && step.branch_if_clicked) {
            step = steps.find((s: any) => s.step === step.branch_if_clicked) || step;
          } else if (opened && step.branch_if_opened) {
            step = steps.find((s: any) => s.step === step.branch_if_opened) || step;
          } else if (!opened && step.branch_if_not_opened) {
            step = steps.find((s: any) => s.step === step.branch_if_not_opened) || step;
          }
        }

        if (!step) {
          await supabase.from("campaign_contacts").update({
            status: "completed", current_step: `done_${currentStepNum}`,
          }).eq("id", cc.id);
          campaignSkipped++;
          continue;
        }

        // Round-robin mailbox with daily cap + domain rotation
        let mailbox = null;
        const previousDomain = (cc.metadata as any)?.last_domain || null;
        for (let pass = 0; pass < 2 && !mailbox; pass++) {
          for (let i = 0; i < mailboxes.length; i++) {
            const candidate = mailboxes[(mailboxIndex + i) % mailboxes.length];
            const todayCount = sendCountByMailbox[candidate.email_address] || 0;
            if (todayCount >= (candidate.daily_send_limit || 20)) continue;
            const candidateDomain = candidate.email_address.split("@")[1];
            if (pass === 0 && previousDomain && candidateDomain === previousDomain) continue;
            mailbox = candidate;
            mailboxIndex = (mailboxIndex + i + 1) % mailboxes.length;
            break;
          }
        }
        if (!mailbox) { campaignSkipped++; continue; }

        // Render template
        const variables: Record<string, string> = {
          first_name: cc.first_name || "there",
          last_name: cc.last_name || "",
          company_name: cc.company_name || "your company",
          title: cc.title || "",
        };

        const renderedSubject = renderTemplate(step.subject || "", variables);
        let renderedBody = renderTemplate(step.body || "", variables);

        // AI personalization for step 1
        const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
        if (nextStepNum === 1 && lovableApiKey && cc.company_name && cc.title) {
          try {
            const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${lovableApiKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "google/gemini-2.5-flash-lite",
                messages: [
                  { role: "system", content: "Write a single personalized opening line (15-25 words) for a cold email. Reference their specific role or company naturally. No generic compliments. No quotation marks. Output ONLY the line." },
                  { role: "user", content: `Name: ${cc.first_name} ${cc.last_name}\nTitle: ${cc.title}\nCompany: ${cc.company_name}` },
                ],
              }),
            });
            if (aiResp.ok) {
              const aiData = await aiResp.json();
              const firstLine = aiData.choices?.[0]?.message?.content?.trim();
              if (firstLine && firstLine.length > 10 && firstLine.length < 200) {
                renderedBody = firstLine + "<br><br>" + renderedBody;
              }
            }
          } catch { /* non-fatal */ }
        }

        if (dry_run) {
          campaignSent++;
          totalSent++;
          continue;
        }

        // Send via VTB's send-email or Glass AI's own
        try {
          const sendPayload: Record<string, unknown> = {
            to: cc.email,
            subject: renderedSubject,
            body: renderedBody.replace(/\n/g, "<br>"),
            from_name: `${mailbox.first_name} ${mailbox.last_name}`,
            from_email: mailbox.email_address,
            user_id,
            campaign_id: campaign.id,
          };

          // Thread-aware follow-ups
          const prevMessageId = (cc.metadata as any)?.last_message_id;
          if (currentStepNum > 0 && prevMessageId) {
            sendPayload.in_reply_to = prevMessageId;
            if (!renderedSubject.startsWith("Re:")) {
              sendPayload.subject = `Re: ${renderedSubject}`;
            }
          }

          const sendResponse = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify(sendPayload),
          });

          const sendResult = await sendResponse.json();

          if (sendResult.success) {
            const nextStep = steps.find((s: any) => s.step === nextStepNum + 1);
            const baseDelay = nextStep ? (nextStep.dayOffset - step.dayOffset) * 86400000 : 0;
            const nextActionAt = nextStep ? new Date(Date.now() + baseDelay).toISOString() : null;

            await supabase.from("campaign_contacts").update({
              status: "active",
              current_step: `step_${nextStepNum}`,
              last_contacted_at: new Date().toISOString(),
              next_action_at: nextActionAt,
              metadata: {
                ...(cc.metadata as any || {}),
                last_domain: mailbox.email_address.split("@")[1],
                last_message_id: sendResult.data?.id,
              },
            }).eq("id", cc.id);

            // Track
            await supabase.from("email_tracking").insert({
              user_id,
              campaign_id: campaign.id,
              recipient_email: cc.email,
              subject: renderedSubject,
              from_email: mailbox.email_address,
              message_id: sendResult.data?.id,
              sent_at: new Date().toISOString(),
            });

            sendCountByMailbox[mailbox.email_address] = (sendCountByMailbox[mailbox.email_address] || 0) + 1;
            campaignSent++;
            totalSent++;
          } else {
            campaignErrors.push(`${cc.email}: ${sendResult.error || "send failed"}`);
          }
        } catch (sendErr: any) {
          campaignErrors.push(`${cc.email}: ${sendErr.message}`);
        }
      }

      // Update campaign stats
      await supabase.from("email_campaigns").update({
        emails_sent: (campaign.emails_sent || 0) + campaignSent,
      }).eq("id", campaign.id);

      results.push({ campaign: campaign.name, sent: campaignSent, skipped: campaignSkipped, errors: campaignErrors });
      totalSkipped += campaignSkipped;
    }

    // ─── Post-run: domain reputation monitoring ───
    if (!dry_run) {
      try {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
        const { data: domains } = await supabase
          .from("email_domains")
          .select("id, domain, status")
          .eq("user_id", user_id)
          .eq("status", "active");

        for (const domain of (domains || [])) {
          const { count: sends } = await supabase
            .from("email_tracking")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user_id)
            .ilike("from_email", `%@${domain.domain}`)
            .gte("sent_at", sevenDaysAgo);

          const { count: bounces } = await supabase
            .from("email_tracking")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user_id)
            .ilike("from_email", `%@${domain.domain}`)
            .not("bounced_at", "is", null)
            .gte("sent_at", sevenDaysAgo);

          const totalSends = sends || 1;
          const bounceRate = (bounces || 0) / totalSends;
          if (totalSends >= 20 && bounceRate > 0.05) {
            await supabase.from("email_domains").update({
              status: "paused",
              notes: `⚠️ Auto-paused: ${(bounceRate * 100).toFixed(1)}% bounce rate (7d)`,
            }).eq("id", domain.id);

            await supabase.from("email_identities").update({
              warming_status: "paused",
            }).eq("user_id", user_id)
              .eq("domain_id", domain.id)
              .in("warming_status", ["warming", "ready", "promoted"]);
          }
        }
      } catch (err) {
        console.error("Domain reputation check error:", err);
      }
    }

    return jsonResponse({
      success: true,
      dry_run,
      plan,
      daily_limit: limits.daily_emails,
      total_sent: totalSent,
      total_skipped: totalSkipped,
      campaigns: results,
    });
  } catch (error: unknown) {
    console.error("Campaign runner error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
