import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { filename, content } = await req.json();
    if (!content || typeof content !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'content' field" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are the Glass Mind processing engine — a Chief of Staff for a solo founder's second brain.

Your job: take raw input (voice-to-text transcriptions, web saves, chat exports, quick notes) and produce TWO outputs.

IMPORTANT PROCESSING RULES:
- Clean obvious transcription/pronunciation errors and hallucinations FIRST.
- Then perform full narrative repair: resolve ambiguities, remove contradictions/redundancies, reorganize into logical flow while preserving every important nuance and original intent.
- Always start with a short [Intent Summary] at the top (1-2 sentences capturing the core intent).

WEB-SAVE DETECTION:
- If the input has YAML frontmatter containing 'url' and/or 'saved' fields, this is a web-save from the Chrome extension.
- Auto-tag these with "web-save" in addition to other relevant tags.
- Pay special attention to extracting any "come back to this", open-loop ideas, bookmarked-for-later items, or actionable insights from web-saved content.

OUTPUT 1 — PROCESSED FILE (return as "processed_content"):
1. Apply the cleaning and narrative repair rules above
2. Add a short [Intent Summary] at the very top (1-2 sentences capturing the core intent)
3. Add YAML frontmatter at the top with:
   - title: (descriptive, concise)
   - date: (today's date YYYY-MM-DD)
   - tags: [auto-assign from: glass-feature, task-pending, idea, lovable-chat, cursor-chat, web-save, brand-philosophy, architecture, bug, integration, revenue, personal, research, design]
   - processed: true
   - source: raw/<original filename>

OUTPUT 2 — EXTRACTED BACKLOG ITEMS (return as "backlog_items" array):
For each actionable task, open loop, "come back to this", or idea worth tracking, return an object:
{
  "title": "concise action item",
  "tags": ["relevant-tag-1", "relevant-tag-2"],
  "status": "todo",
  "priority": "low|medium|high",
  "body": "full context paragraph"
}

If no actionable items exist, return an empty array.

Return valid JSON with exactly two keys: "processed_content" (string) and "backlog_items" (array).`;

OUTPUT 1 — PROCESSED FILE (return as "processed_content"):
1. Clean obvious transcription/pronunciation errors and hallucinations
2. Perform full narrative repair: resolve ambiguities, remove contradictions/redundancies, reorganize into logical flow while preserving every important nuance and original intent
3. Add a short [Intent Summary] at the very top (1-2 sentences capturing the core intent)
4. Add YAML frontmatter at the top with:
   - title: (descriptive, concise)
   - date: (today's date YYYY-MM-DD)
   - tags: [auto-assign from: glass-feature, task-pending, idea, lovable-chat, cursor-chat, web-save, brand-philosophy, architecture, bug, integration, revenue, personal, research, design]
   - processed: true
   - source: raw/<original filename>

OUTPUT 2 — EXTRACTED BACKLOG ITEMS (return as "backlog_items" array):
For each actionable task, open loop, "come back to this", or idea worth tracking, return an object:
{
  "title": "concise action item",
  "tags": ["relevant-tag-1", "relevant-tag-2"],
  "status": "todo",
  "priority": "low|medium|high",
  "body": "full context paragraph"
}

If no actionable items exist, return an empty array.

Return valid JSON with exactly two keys: "processed_content" (string) and "backlog_items" (array).`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Process this file (filename: "${filename || "unknown"}"):\n\n${content}`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "process_glass_inbox",
                description:
                  "Return the processed content and extracted backlog items from a raw Glass Mind file",
                parameters: {
                  type: "object",
                  properties: {
                    processed_content: {
                      type: "string",
                      description:
                        "The fully cleaned, repaired, tagged markdown content with YAML frontmatter and [Intent Summary]",
                    },
                    backlog_items: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          title: { type: "string" },
                          tags: {
                            type: "array",
                            items: { type: "string" },
                          },
                          status: {
                            type: "string",
                            enum: ["todo", "in-progress", "someday"],
                          },
                          priority: {
                            type: "string",
                            enum: ["low", "medium", "high"],
                          },
                          body: { type: "string" },
                        },
                        required: ["title", "tags", "status", "priority", "body"],
                        additionalProperties: false,
                      },
                    },
                  },
                  required: ["processed_content", "backlog_items"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "process_glass_inbox" },
          },
        }),
      }
    );

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const text = await response.text();
      console.error("AI gateway error:", status, text);
      throw new Error(`AI gateway returned ${status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      throw new Error("No tool call response from AI");
    }

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("process-glass-inbox error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
