import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { user_id, events } = await req.json();

    if (!user_id || !events?.length) {
      return new Response(JSON.stringify({ error: "user_id and events[] required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use AI to generate meeting prep context from calendar events
    const aiResponse = await fetch("https://api.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are a meeting prep assistant for Glass AI. Given upcoming calendar events, generate actionable prep notes for each meeting.

For each event return a JSON object with:
- event_title: string
- start_time: ISO string
- prep_notes: string (2-3 sentences of what to prepare)
- key_attendees: string[] (notable attendees)
- suggested_actions: string[] (things to do before the meeting)
- priority: "high" | "medium" | "low"

Return a JSON array. Focus on actionable intelligence. Return ONLY valid JSON.`,
          },
          {
            role: "user",
            content: JSON.stringify(events),
          },
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI analysis failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const raw = aiData.choices?.[0]?.message?.content || "[]";
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const prepItems = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    // Store meeting prep as behavioral memory entries
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date().toISOString();
    // Meeting prep expires after 7 days
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const records = prepItems.map((item: any) => ({
      user_id,
      type: "meeting",
      label: `Meeting prep: ${item.event_title}`,
      value: JSON.stringify({
        prep_notes: item.prep_notes,
        key_attendees: item.key_attendees,
        suggested_actions: item.suggested_actions,
        priority: item.priority,
        start_time: item.start_time,
      }),
      field_name: "meeting_prep",
      field_type: "json",
      source_title: item.event_title,
      domain: "calendar",
      captured_at: now,
      expires_at: expiresAt,
      embedding_text: `Meeting: ${item.event_title}. ${item.prep_notes}`,
    }));

    if (records.length > 0) {
      const { error: insertErr } = await supabase
        .from("behavioral_memory")
        .insert(records);
      if (insertErr) throw insertErr;
    }

    return new Response(
      JSON.stringify({
        success: true,
        meetings_processed: prepItems.length,
        prep: prepItems,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
