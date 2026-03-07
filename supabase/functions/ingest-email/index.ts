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
    const { subject, body, sender, forwarded_from, user_id } = await req.json();

    if (!body || !user_id) {
      return new Response(JSON.stringify({ error: "body and user_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use Lovable AI to parse the email into structured entities
    const aiResponse = await fetch("https://api.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an email parser for the Glass AI Second Brain. Extract structured entities from forwarded emails.
Return a JSON array of entities, each with:
- type: "contact" | "meeting" | "decision" | "action_item" | "reference" | "deadline" | "key_fact"
- label: short description
- value: the extracted content
- field_name: category (e.g. "email", "phone", "date", "task")
- field_type: data type hint

Focus on actionable intelligence: decisions made, action items, deadlines, key contacts, reference numbers, and important facts.
Strip signatures, disclaimers, and boilerplate. Return ONLY valid JSON array.`,
          },
          {
            role: "user",
            content: `Subject: ${subject || "(no subject)"}\nFrom: ${sender || "unknown"}\nForwarded from: ${forwarded_from || "N/A"}\n\n${body}`,
          },
        ],
        temperature: 0.2,
        max_tokens: 2000,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI parse failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const raw = aiData.choices?.[0]?.message?.content || "[]";
    
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const entities = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    // Store each entity in behavioral_memory
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(); // 90-day retention

    const records = entities.map((e: any) => ({
      user_id,
      type: e.type || "key_fact",
      label: e.label || "Email extract",
      value: e.value,
      field_name: e.field_name || null,
      field_type: e.field_type || null,
      source_title: `Email: ${subject || "(no subject)"}`,
      source_url: `mailto:${sender || "unknown"}`,
      domain: "email",
      captured_at: now,
      expires_at: expiresAt,
      embedding_text: `${e.label}: ${e.value}`,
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
        entities_extracted: records.length,
        types: [...new Set(entities.map((e: any) => e.type))],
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
