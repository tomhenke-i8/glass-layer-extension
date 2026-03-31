/**
 * CRM Auto-Population Hooks
 * 
 * After an agent run completes or outreach is approved, this module
 * creates/updates CRM records (contacts, companies, deals, activities).
 */
import { supabase } from "@/integrations/supabase/client";

interface RunOutput {
  goal: string;
  actions: Array<{
    action_type: string;
    result_data: Record<string, any> | null;
    description: string;
  }>;
}

// ── Outreach-specific CRM sync ──

interface OutreachSyncParams {
  targetName: string;
  channel: string;
  draft: Record<string, string>;
  edits: Record<string, string>;
  auditLink?: string;
  runId?: string;
}

const CHANNEL_LABELS: Record<string, string> = {
  x_dm: "X DM",
  linkedin_message: "LinkedIn Message",
  youtube_email: "YouTube Business Email",
  contact_form: "Website Contact Form",
  direct_email: "Direct Email",
};

/**
 * When the user approves an outreach draft, auto-create:
 * 1. Company record (from target name)
 * 2. Contact record (linked to company)
 * 3. Deal record (stage: "outreach_sent")
 * 4. Contact activity log entry
 */
export async function syncOutreachToCRM(params: OutreachSyncParams) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const userId = user.id;
  const channelLabel = CHANNEL_LABELS[params.channel] || params.channel;

  // 1. Create or find company
  const nameParts = params.targetName.split(" ");
  const companyName = params.targetName; // For influencers, use their name as "company"

  const { data: existingCompanies } = await supabase
    .from("companies")
    .select("id")
    .eq("user_id", userId)
    .ilike("name", companyName)
    .limit(1);

  let companyId: string;
  if (existingCompanies && existingCompanies.length > 0) {
    companyId = existingCompanies[0].id;
  } else {
    const { data: newCompany } = await supabase
      .from("companies")
      .insert({
        user_id: userId,
        name: companyName,
        notes: `Influencer/creator target. Channel: ${channelLabel}.`,
        metadata: { source: "outreach_agent", channel: params.channel },
      })
      .select("id")
      .single();
    companyId = newCompany?.id;
  }

  // 2. Create contact
  const { data: existingContacts } = await supabase
    .from("contacts")
    .select("id")
    .eq("user_id", userId)
    .eq("first_name", nameParts[0] || params.targetName)
    .eq("last_name", nameParts.slice(1).join(" ") || null)
    .limit(1);

  let contactId: string;
  if (existingContacts && existingContacts.length > 0) {
    contactId = existingContacts[0].id;
    // Update last activity
    await supabase.from("contacts").update({
      last_activity_at: new Date().toISOString(),
    }).eq("id", contactId);
  } else {
    const { data: newContact } = await supabase
      .from("contacts")
      .insert({
        user_id: userId,
        first_name: nameParts[0] || params.targetName,
        last_name: nameParts.slice(1).join(" ") || null,
        company_id: companyId || null,
        source: "outreach_agent",
        tags: ["influencer", `channel:${params.channel}`],
        notes: `Outreach via ${channelLabel}. ${params.auditLink ? `Audit: ${params.auditLink}` : ""}`,
        last_activity_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    contactId = newContact?.id;
  }

  // 3. Create deal
  const { data: deal } = await supabase
    .from("deals")
    .insert({
      user_id: userId,
      title: `Outreach: ${params.targetName}`,
      stage: "outreach_sent",
      contact_id: contactId || null,
      company_id: companyId || null,
      notes: `${channelLabel} outreach sent. ${params.auditLink ? `Audit: ${params.auditLink}` : ""}`,
      metadata: {
        channel: params.channel,
        run_id: params.runId,
        audit_link: params.auditLink,
        draft_snapshot: { ...params.draft, ...params.edits },
      },
    })
    .select("id")
    .single();

  // 4. Log activity
  if (contactId) {
    await supabase.from("contact_activities").insert({
      user_id: userId,
      contact_id: contactId,
      deal_id: deal?.id || null,
      activity_type: "outreach",
      title: `${channelLabel} outreach sent`,
      description: `Approved and queued outreach via ${channelLabel}. ${params.auditLink ? `Includes audit report.` : ""}`,
      metadata: {
        channel: params.channel,
        run_id: params.runId,
        message_preview: (params.edits?.message || params.draft?.message || params.edits?.body || params.draft?.body || "").slice(0, 200),
      },
    });
  }

  console.log(`Outreach CRM sync complete: ${params.targetName} via ${channelLabel}`);
}

// ── General agent run CRM sync ──

export async function syncRunToCRM(userId: string, runId: string, output: RunOutput) {
  try {
    const cognitiveOutputs = output.actions
      .filter(a => a.result_data?.cognitive_output)
      .map(a => a.result_data!.cognitive_output as string)
      .join("\n\n");

    if (!cognitiveOutputs || cognitiveOutputs.length < 50) return;

    const { data, error } = await supabase.functions.invoke("extract-entities", {
      body: {
        text: cognitiveOutputs.substring(0, 5000),
        extract_types: ["contact", "company", "deal_signal"],
        context: `Agent run goal: ${output.goal}`,
      },
    });

    if (error || !data?.entities) return;

    for (const company of data.entities.companies || []) {
      await supabase.from("companies").upsert({
        user_id: userId,
        name: company.name,
        domain: company.domain || null,
        industry: company.industry || null,
        website: company.website || null,
        notes: `Auto-created from agent run: ${output.goal}`,
      }, { onConflict: "user_id,name" as any }).select();
    }

    for (const contact of data.entities.contacts || []) {
      await supabase.from("contacts").insert({
        user_id: userId,
        first_name: contact.first_name || null,
        last_name: contact.last_name || null,
        email: contact.email || null,
        title: contact.title || null,
        source: "agent_run",
        notes: `Discovered during: ${output.goal}`,
        tags: ["agent-discovered"],
      });
    }

    for (const signal of data.entities.deal_signals || []) {
      await supabase.from("deals").insert({
        user_id: userId,
        title: signal.title || `Opportunity from: ${output.goal.slice(0, 50)}`,
        stage: signal.stage || "lead",
        notes: signal.notes || `Auto-created from agent findings`,
      });
    }

    await supabase
      .from("agent_runs")
      .update({ crm_synced: true } as any)
      .eq("id", runId);

    console.log(`CRM sync complete for run ${runId}`);
  } catch (e) {
    console.error("CRM sync failed:", e);
  }
}
