// Batch Task Audit — runs all consumer tasks through the chat function
// and stores input/output pairs in task_audit_results for quality review.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { tasks, run_id } = await req.json();

    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return new Response(JSON.stringify({ error: "No tasks provided" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const auditRunId = run_id || crypto.randomUUID();
    const results: Array<{ task_label: string; status: string; alignment_score?: number }> = [];

    // Process tasks sequentially to avoid rate limits
    for (const task of tasks) {
      const { label, prompt, category, steps } = task;

      const inputPrompt = `You are Glass AI, executing a task for the user. The task is "${label}".

Here are the steps to execute:
${(steps || []).map((s: string, i: number) => `${i + 1}. ${s}`).join("\n")}

Execute each step and provide concrete, actionable results. For each step:
- Show what you found or did
- Provide specific details, names, drafts, or recommendations
- Use markdown formatting for readability

If a step requires access to external services you don't have (like email or calendar), describe what WOULD happen and provide the draft content ready to use.

Deliver the full results now.`;

      try {
        // Call the chat function internally
        const chatResponse = await fetch(`${supabaseUrl}/functions/v1/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${anonKey}`,
          },
          body: JSON.stringify({
            messages: [{ role: "user", content: inputPrompt }],
            pageContext: { title: `Audit: ${label}`, url: "/batch-audit" },
          }),
        });

        const chatData = await chatResponse.json();
        const output = chatData?.content || chatData?.reply || chatData?.message || null;

        // Basic alignment check: does the output reference the task topic?
        let alignmentScore = 0;
        let alignmentNotes = "";

        if (output) {
          const labelWords = label.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3);
          const matchedWords = labelWords.filter((w: string) => output.toLowerCase().includes(w));
          alignmentScore = labelWords.length > 0 ? Math.round((matchedWords.length / labelWords.length) * 100) : 50;

          if (alignmentScore >= 70) {
            alignmentNotes = "Good — output references task topic well";
          } else if (alignmentScore >= 40) {
            alignmentNotes = "Partial — output loosely relates to task";
          } else {
            alignmentNotes = "Weak — output may not match task intent";
          }

          // Check if output has substance (not just a generic refusal)
          if (output.length < 100) {
            alignmentScore = Math.min(alignmentScore, 20);
            alignmentNotes += "; Very short output";
          }
        }

        await supabase.from("task_audit_results").insert({
          run_id: auditRunId,
          task_source: "consumer",
          task_label: label,
          task_category: category || "unknown",
          input_prompt: inputPrompt,
          input_steps: steps || [],
          output_response: output || "No output returned",
          alignment_score: alignmentScore,
          alignment_notes: alignmentNotes,
          status: output ? "completed" : "no_output",
        });

        results.push({ task_label: label, status: "completed", alignment_score: alignmentScore });
      } catch (taskError) {
        await supabase.from("task_audit_results").insert({
          run_id: auditRunId,
          task_source: "consumer",
          task_label: label,
          task_category: category || "unknown",
          input_prompt: inputPrompt,
          input_steps: steps || [],
          status: "error",
          error_message: taskError instanceof Error ? taskError.message : String(taskError),
        });

        results.push({ task_label: label, status: "error" });
      }

      // Small delay between tasks to avoid overwhelming the chat function
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    const summary = {
      run_id: auditRunId,
      total: results.length,
      completed: results.filter(r => r.status === "completed").length,
      errors: results.filter(r => r.status === "error").length,
      avg_alignment: Math.round(
        results.filter(r => r.alignment_score != null).reduce((sum, r) => sum + (r.alignment_score || 0), 0) /
        Math.max(1, results.filter(r => r.alignment_score != null).length)
      ),
      results,
    };

    return new Response(JSON.stringify(summary), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
