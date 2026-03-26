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
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const authHeader = req.headers.get("authorization");
    const { data: { user } } = await supabase.auth.getUser(authHeader?.replace("Bearer ", "") || "");
    if (!user) throw new Error("Not authenticated");

    const { mode = "recent", days = 60 } = await req.json().catch(() => ({}));

    // Get Outlook connection
    const { data: conn } = await supabase
      .from("outlook_connections")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (!conn) {
      return new Response(
        JSON.stringify({ error: "No Outlook connection found. Connect your account first." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if token needs refresh
    let accessToken = conn.access_token;
    if (conn.token_expires_at && new Date(conn.token_expires_at) < new Date()) {
      const clientId = Deno.env.get("MICROSOFT_CLIENT_ID")!;
      const clientSecret = Deno.env.get("MICROSOFT_CLIENT_SECRET")!;

      const tokenRes = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: conn.refresh_token || "",
          grant_type: "refresh_token",
          scope: "openid email profile offline_access Mail.Read",
        }),
      });

      const tokens = await tokenRes.json();
      if (tokens.error) throw new Error("Token refresh failed. Please reconnect Outlook.");

      accessToken = tokens.access_token;
      await supabase.from("outlook_connections").update({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || conn.refresh_token,
        token_expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("id", conn.id);
    }

    // Fetch emails from Microsoft Graph
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - days);
    const filter = `receivedDateTime ge ${sinceDate.toISOString()}`;

    // Fetch up to 100 emails (paginated if needed for backfill)
    const limit = mode === "backfill" ? 100 : 25;
    const graphUrl = `https://graph.microsoft.com/v1.0/me/messages?$filter=${encodeURIComponent(filter)}&$orderby=receivedDateTime desc&$top=${limit}&$select=id,subject,from,receivedDateTime,bodyPreview,isRead,importance`;

    const emailRes = await fetch(graphUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!emailRes.ok) {
      const errBody = await emailRes.text();
      throw new Error(`Graph API error ${emailRes.status}: ${errBody}`);
    }

    const emailData = await emailRes.json();
    const messages = emailData.value || [];

    if (messages.length === 0) {
      await supabase.from("outlook_connections").update({
        last_sync_at: new Date().toISOString(),
        sync_status: "synced",
      }).eq("id", conn.id);

      return new Response(
        JSON.stringify({ success: true, triaged: 0, message: "No new emails to triage" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check which message IDs we already have
    const msgIds = messages.map((m: any) => m.id);
    const { data: existing } = await supabase
      .from("email_triage")
      .select("message_id")
      .eq("user_id", user.id)
      .in("message_id", msgIds);

    const existingIds = new Set((existing || []).map((e: any) => e.message_id));
    const newMessages = messages.filter((m: any) => !existingIds.has(m.id));

    if (newMessages.length === 0) {
      await supabase.from("outlook_connections").update({
        last_sync_at: new Date().toISOString(),
        sync_status: "synced",
      }).eq("id", conn.id);

      return new Response(
        JSON.stringify({ success: true, triaged: 0, message: "All emails already triaged" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // AI triage batch
    const emailSummaries = newMessages.map((m: any) => ({
      id: m.id,
      subject: m.subject || "(no subject)",
      from: m.from?.emailAddress?.name || m.from?.emailAddress?.address || "Unknown",
      fromEmail: m.from?.emailAddress?.address || "",
      preview: (m.bodyPreview || "").slice(0, 300),
      date: m.receivedDateTime,
      importance: m.importance,
      isRead: m.isRead,
    }));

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
            content: `You are an email triage AI for a busy insurance broker / business owner. Classify each email by priority and provide a 1-line action summary.

Return a JSON array with one object per email:
{
  "id": "message_id",
  "priority": "high" | "medium" | "low",
  "category": "proposal_request" | "client_update" | "meeting" | "financial" | "newsletter" | "marketing" | "internal" | "personal" | "junk",
  "action_required": true/false,
  "summary": "1-line description of what this email needs"
}

Priority rules:
- HIGH: Proposals, RFPs, client requests needing response, urgent deadlines, money matters
- MEDIUM: Updates worth reading, meeting requests, professional correspondence
- LOW: Newsletters, marketing, FYI-only, automated notifications, junk

Be aggressive about marking junk/marketing as LOW. The user gets few important emails mixed in with noise — help them find the signal.
Return ONLY valid JSON array.`,
          },
          {
            role: "user",
            content: JSON.stringify(emailSummaries),
          },
        ],
        temperature: 0.1,
        max_tokens: 4000,
      }),
    });

    if (!aiResponse.ok) throw new Error(`AI triage failed: ${aiResponse.status}`);

    const aiData = await aiResponse.json();
    const raw = aiData.choices?.[0]?.message?.content || "[]";
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const triageResults = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    // Build lookup
    const triageMap = new Map(triageResults.map((t: any) => [t.id, t]));

    // Insert triage records
    const records = newMessages.map((m: any) => {
      const triage = triageMap.get(m.id) || {
        priority: "low",
        category: "junk",
        action_required: false,
        summary: "Uncategorized email",
      };

      return {
        user_id: user.id,
        outlook_connection_id: conn.id,
        message_id: m.id,
        subject: m.subject || "(no subject)",
        sender_name: m.from?.emailAddress?.name || null,
        sender_email: m.from?.emailAddress?.address || null,
        received_at: m.receivedDateTime,
        priority: triage.priority || "low",
        category: triage.category || "junk",
        ai_summary: triage.summary || null,
        action_required: triage.action_required || false,
        is_read: m.isRead || false,
        raw_snippet: (m.bodyPreview || "").slice(0, 500),
      };
    });

    const { error: insertErr } = await supabase
      .from("email_triage")
      .upsert(records, { onConflict: "user_id,message_id" });

    if (insertErr) throw insertErr;

    // Update sync status
    await supabase.from("outlook_connections").update({
      last_sync_at: new Date().toISOString(),
      sync_status: "synced",
    }).eq("id", conn.id);

    const highCount = records.filter(r => r.priority === "high").length;
    const medCount = records.filter(r => r.priority === "medium").length;

    return new Response(
      JSON.stringify({
        success: true,
        triaged: records.length,
        high_priority: highCount,
        medium_priority: medCount,
        low_priority: records.length - highCount - medCount,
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
