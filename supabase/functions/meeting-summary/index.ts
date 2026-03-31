import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    const supabase = createClient(supabaseUrl, serviceKey);

    const { action, booking_id, transcript, recording_url } = await req.json();

    if (action === "summarize") {
      if (!booking_id || !transcript) throw new Error("booking_id and transcript required");

      // Fetch booking for context
      const { data: booking } = await supabase
        .from("bookings")
        .select("*")
        .eq("id", booking_id)
        .single();

      if (!booking) throw new Error("Booking not found");

      // Use Lovable AI to summarize
      const aiResponse = await fetch("https://api.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${lovableApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are a meeting summarizer for a sales meeting. Output JSON with:
- summary: 2-3 sentence meeting summary
- action_items: array of specific follow-up tasks
- key_topics: array of topics discussed
- sentiment: "positive", "neutral", or "negative"
- follow_up_draft: a professional follow-up email draft referencing specific points discussed`,
            },
            {
              role: "user",
              content: `Meeting with ${booking.client_name} (${booking.client_company || "Unknown company"}).
Transcript:
${transcript}`,
            },
          ],
          response_format: { type: "json_object" },
        }),
      });

      const aiData = await aiResponse.json();
      const content = aiData.choices?.[0]?.message?.content;
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch {
        parsed = { summary: content, action_items: [], key_topics: [], sentiment: "neutral", follow_up_draft: "" };
      }

      // Save recording + summary
      const { data: recording, error: recErr } = await supabase
        .from("meeting_recordings")
        .insert({
          booking_id,
          user_id: booking.user_id,
          recording_url: recording_url || null,
          transcript,
          ai_summary: parsed.summary,
          action_items: parsed.action_items || [],
          key_topics: parsed.key_topics || [],
          sentiment: parsed.sentiment || "neutral",
          follow_up_drafted: !!parsed.follow_up_draft,
        })
        .select()
        .single();

      if (recErr) throw recErr;

      // Update booking status
      await supabase
        .from("bookings")
        .update({ status: "completed" })
        .eq("id", booking_id);

      // If there's a linked campaign contact, update their status
      if (booking.campaign_contact_id) {
        await supabase
          .from("campaign_contacts")
          .update({
            notes: `Meeting completed. ${parsed.summary}`,
            lead_status: "responding",
          })
          .eq("id", booking.campaign_contact_id);
      }

      return new Response(JSON.stringify({
        success: true,
        recording: recording,
        summary: parsed,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "draft_followup") {
      const { recording_id } = await req.json();
      // Fetch recording and booking
      const { data: rec } = await supabase
        .from("meeting_recordings")
        .select("*, bookings(*)")
        .eq("id", recording_id)
        .single();

      if (!rec) throw new Error("Recording not found");

      const aiResponse = await fetch("https://api.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${lovableApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: "Write a concise, professional follow-up email after a sales meeting. Reference specific discussion points and action items. Keep it under 200 words.",
            },
            {
              role: "user",
              content: `Meeting summary: ${rec.ai_summary}\nAction items: ${JSON.stringify(rec.action_items)}\nClient: ${rec.bookings?.client_name} at ${rec.bookings?.client_company}`,
            },
          ],
        }),
      });

      const aiData = await aiResponse.json();
      const draft = aiData.choices?.[0]?.message?.content || "";

      return new Response(JSON.stringify({ success: true, draft }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: any) {
    console.error("meeting-summary error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
