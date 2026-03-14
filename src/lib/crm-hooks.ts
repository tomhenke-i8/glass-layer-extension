/**
 * CRM Auto-Population Hooks
 * 
 * After an agent run completes, this module extracts entities from
 * the run's output and creates/updates CRM records (contacts, companies, deals).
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

export async function syncRunToCRM(userId: string, runId: string, output: RunOutput) {
  try {
    // Extract entities from cognitive outputs
    const cognitiveOutputs = output.actions
      .filter(a => a.result_data?.cognitive_output)
      .map(a => a.result_data!.cognitive_output as string)
      .join("\n\n");

    if (!cognitiveOutputs || cognitiveOutputs.length < 50) return;

    // Use AI to extract structured CRM data
    const { data, error } = await supabase.functions.invoke("extract-entities", {
      body: {
        text: cognitiveOutputs.substring(0, 5000),
        extract_types: ["contact", "company", "deal_signal"],
        context: `Agent run goal: ${output.goal}`,
      },
    });

    if (error || !data?.entities) return;

    // Create companies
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

    // Create contacts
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

    // Create deals from strong signals
    for (const signal of data.entities.deal_signals || []) {
      await supabase.from("deals").insert({
        user_id: userId,
        title: signal.title || `Opportunity from: ${output.goal.slice(0, 50)}`,
        stage: signal.stage || "lead",
        notes: signal.notes || `Auto-created from agent findings`,
      });
    }

    // Mark run as CRM-synced
    await supabase
      .from("agent_runs")
      .update({ crm_synced: true } as any)
      .eq("id", runId);

    console.log(`CRM sync complete for run ${runId}`);
  } catch (e) {
    console.error("CRM sync failed:", e);
  }
}
