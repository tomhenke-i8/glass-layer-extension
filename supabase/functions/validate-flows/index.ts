import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FlowIssue {
  severity: "critical" | "warning" | "info";
  component: string;
  issue: string;
  suggestion: string;
}

interface FlowReport {
  timestamp: string;
  total_checks: number;
  issues: FlowIssue[];
  summary: string;
  ai_reasoning: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { scope = "full" } = await req.json().catch(() => ({}));

    const issues: FlowIssue[] = [];
    let totalChecks = 0;

    // ═══ CHECK 1: Agent workflow step coherence ═══
    totalChecks++;
    const { data: workflows } = await supabase
      .from("agent_workflows")
      .select("id, name, steps, category")
      .eq("is_active", true)
      .limit(100);

    if (workflows) {
      for (const wf of workflows) {
        const steps = wf.steps as any[];
        if (!Array.isArray(steps) || steps.length === 0) {
          issues.push({
            severity: "warning",
            component: `workflow:${wf.name}`,
            issue: "Workflow has no steps defined",
            suggestion: "Add at least one step or deactivate the workflow",
          });
          continue;
        }
        // Check: does any step reference a capability that doesn't exist?
        for (let i = 1; i < steps.length; i++) {
          const prev = steps[i - 1];
          const curr = steps[i];
          // If a step says "send email" but previous step doesn't produce contact data
          if (
            curr.action_type === "send_email" &&
            prev.action_type !== "api_call" &&
            prev.action_type !== "web_navigate"
          ) {
            issues.push({
              severity: "warning",
              component: `workflow:${wf.name}`,
              issue: `Step ${i + 1} sends email but step ${i} (${prev.action_type}) may not provide recipient data`,
              suggestion: "Ensure a data-fetching step precedes email sends",
            });
          }
        }
        // Check: high-risk steps without consent
        for (const step of steps) {
          if (
            ["send_email", "web_click", "post_social"].includes(step.action_type) &&
            !step.consent_required
          ) {
            issues.push({
              severity: "critical",
              component: `workflow:${wf.name}`,
              issue: `Destructive action "${step.action_type}" (${step.description}) does not require consent`,
              suggestion: "Set consent_required: true for all send/click/post actions",
            });
          }
        }
      }
    }

    // ═══ CHECK 2: Campaign contacts without campaigns ═══
    totalChecks++;
    const { count: orphanedContacts } = await supabase
      .from("campaign_contacts")
      .select("id", { count: "exact", head: true })
      .is("campaign_id", null);

    if (orphanedContacts && orphanedContacts > 0) {
      issues.push({
        severity: "warning",
        component: "campaign_contacts",
        issue: `${orphanedContacts} contacts have no associated campaign`,
        suggestion: "Clean up orphaned contacts or assign them to a campaign",
      });
    }

    // ═══ CHECK 3: Active campaigns with zero contacts ═══
    totalChecks++;
    const { data: activeCampaigns } = await supabase
      .from("email_campaigns")
      .select("id, name, total_leads, status")
      .in("status", ["active", "running"]);

    if (activeCampaigns) {
      for (const c of activeCampaigns) {
        if (c.total_leads === 0) {
          issues.push({
            severity: "critical",
            component: `campaign:${c.name}`,
            issue: "Active campaign has zero contacts",
            suggestion: "Pause campaign or import contacts before sending",
          });
        }
      }
    }

    // ═══ CHECK 4: Agent runs stuck in progress ═══
    totalChecks++;
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const { data: stuckRuns } = await supabase
      .from("agent_runs")
      .select("id, goal, status, started_at")
      .eq("status", "running")
      .lt("started_at", twoHoursAgo)
      .limit(10);

    if (stuckRuns && stuckRuns.length > 0) {
      issues.push({
        severity: "warning",
        component: "agent_runs",
        issue: `${stuckRuns.length} agent runs have been in 'running' state for over 2 hours`,
        suggestion: "These may be stuck — mark as failed or investigate",
      });
    }

    // ═══ CHECK 5: Email domains health ═══
    totalChecks++;
    const { data: domains } = await supabase
      .from("email_domains")
      .select("domain, dns_verified, dkim_verified, dmarc_verified, status");

    if (domains) {
      for (const d of domains) {
        if (d.status === "active" && !d.dkim_verified) {
          issues.push({
            severity: "critical",
            component: `email_domain:${d.domain}`,
            issue: "Active domain missing DKIM verification — emails will likely go to spam",
            suggestion: "Configure DKIM DNS records for this domain",
          });
        }
        if (d.status === "active" && !d.dmarc_verified) {
          issues.push({
            severity: "warning",
            component: `email_domain:${d.domain}`,
            issue: "Active domain missing DMARC — reduces deliverability",
            suggestion: "Add a DMARC DNS record",
          });
        }
      }
    }

    // ═══ CHECK 6: Booking pages with no availability ═══
    totalChecks++;
    const { data: bookingPages } = await supabase
      .from("booking_pages")
      .select("id, title, slug, is_active");

    if (bookingPages) {
      for (const bp of bookingPages.filter((b) => b.is_active)) {
        const { count } = await supabase
          .from("booking_availability")
          .select("id", { count: "exact", head: true })
          .eq("booking_page_id", bp.id);

        if (!count || count === 0) {
          issues.push({
            severity: "warning",
            component: `booking:${bp.title}`,
            issue: "Active booking page has no availability slots configured",
            suggestion: "Add availability windows or deactivate the page",
          });
        }
      }
    }

    // ═══ CHECK 7: Credential expiration ═══
    totalChecks++;
    const { data: creds } = await supabase
      .from("agent_credentials")
      .select("service_name, token_expires_at, is_active")
      .eq("is_active", true)
      .not("token_expires_at", "is", null);

    if (creds) {
      const now = new Date();
      for (const c of creds) {
        if (new Date(c.token_expires_at!) < now) {
          issues.push({
            severity: "critical",
            component: `credential:${c.service_name}`,
            issue: "Token has expired — agent actions using this service will fail",
            suggestion: "Re-authenticate with this service to refresh the token",
          });
        }
      }
    }

    // ═══ CHECK 8: Deals without contacts ═══
    totalChecks++;
    const { data: orphanedDeals } = await supabase
      .from("deals")
      .select("id, title")
      .is("contact_id", null)
      .limit(20);

    if (orphanedDeals && orphanedDeals.length > 0) {
      issues.push({
        severity: "info",
        component: "deals",
        issue: `${orphanedDeals.length} deals have no associated contact`,
        suggestion: "Link deals to contacts for better CRM tracking",
      });
    }

    // ═══ AI Reasoning Layer ═══
    let aiReasoning = "";
    if (scope === "full" && issues.length > 0) {
      try {
        const aiPrompt = `You are a quality assurance AI for Glass AI, a marketing/CRM platform. Review these diagnostic findings and provide:
1. Priority ranking of what to fix first
2. Any patterns you notice (e.g., systematic gaps)
3. Risk assessment — could any of these cause user-facing failures?
4. One-paragraph executive summary

Findings:
${JSON.stringify(issues, null, 2)}

Be specific, actionable, and concise. No fluff.`;

        const aiResponse = await fetch(`${supabaseUrl}/functions/v1/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseKey}`,
          },
          body: JSON.stringify({
            messages: [{ role: "user", content: aiPrompt }],
            temperature: 0.3,
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          aiReasoning = aiData?.reply || aiData?.choices?.[0]?.message?.content || "AI analysis unavailable";
        }
      } catch {
        aiReasoning = "AI reasoning layer unavailable — showing raw findings only.";
      }
    }

    const criticalCount = issues.filter((i) => i.severity === "critical").length;
    const warningCount = issues.filter((i) => i.severity === "warning").length;
    const infoCount = issues.filter((i) => i.severity === "info").length;

    const report: FlowReport = {
      timestamp: new Date().toISOString(),
      total_checks: totalChecks,
      issues,
      summary: `${totalChecks} checks completed. ${criticalCount} critical, ${warningCount} warnings, ${infoCount} info.`,
      ai_reasoning: aiReasoning,
    };

    return new Response(JSON.stringify(report), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
