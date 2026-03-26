import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const AI_GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    const { action, config_id, mode = "recent", days = 1 } = await req.json();

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get the sync config
    const { data: config } = await adminClient
      .from("email_sync_config")
      .select("*")
      .eq("id", config_id)
      .eq("user_id", user.id)
      .single();

    if (!config) throw new Error("Email account not found");

    // Check if token needs refresh
    if (config.token_expires_at && new Date(config.token_expires_at) < new Date()) {
      await refreshToken(adminClient, config);
      // Re-fetch updated config
      const { data: refreshed } = await adminClient
        .from("email_sync_config")
        .select("*")
        .eq("id", config_id)
        .single();
      if (refreshed) Object.assign(config, refreshed);
    }

    // Action: sync — fetch and triage emails
    if (action === "sync") {
      await adminClient.from("email_sync_config").update({ sync_status: "syncing" }).eq("id", config_id);

      let emails: any[] = [];
      
      if (config.provider === "google") {
        emails = await fetchGmailMessages(config, mode, days);
      } else if (config.provider === "microsoft") {
        emails = await fetchOutlookMessages(config, mode, days);
      }

      if (emails.length === 0) {
        await adminClient.from("email_sync_config").update({
          sync_status: "connected",
          last_sync_at: new Date().toISOString(),
        }).eq("id", config_id);

        return new Response(JSON.stringify({
          triaged: 0, high_priority: 0, message: "No new emails to process",
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // AI triage in batches of 20
      let totalHigh = 0;
      const BATCH_SIZE = 20;

      for (let i = 0; i < emails.length; i += BATCH_SIZE) {
        const batch = emails.slice(i, i + BATCH_SIZE);
        const triageResults = await triageEmails(batch);

        for (const result of triageResults) {
          const email = batch.find(e => e.external_id === result.external_id);
          if (!email) continue;

          if (result.priority === "high") totalHigh++;

          await adminClient.from("email_triage").upsert({
            user_id: user.id,
            sync_config_id: config_id,
            external_id: email.external_id,
            thread_id: email.thread_id,
            subject: email.subject,
            sender_name: email.sender_name,
            sender_email: email.sender_email,
            raw_snippet: email.snippet,
            received_at: email.received_at,
            priority: result.priority,
            category: result.category,
            ai_summary: result.summary,
            action_required: result.action_required,
            suggested_action: result.suggested_action,
          }, { onConflict: "user_id,external_id" });
        }
      }

      await adminClient.from("email_sync_config").update({
        sync_status: "connected",
        last_sync_at: new Date().toISOString(),
      }).eq("id", config_id);

      return new Response(JSON.stringify({
        triaged: emails.length,
        high_priority: totalHigh,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Action: calendar_sync — sync calendar events
    if (action === "calendar_sync") {
      let events: any[] = [];

      if (config.provider === "google") {
        events = await fetchGoogleCalendar(config);
      } else if (config.provider === "microsoft") {
        events = await fetchOutlookCalendar(config);
      }

      for (const event of events) {
        await adminClient.from("calendar_events").upsert({
          user_id: user.id,
          sync_config_id: config_id,
          external_id: event.external_id,
          title: event.title,
          description: event.description,
          location: event.location,
          start_time: event.start_time,
          end_time: event.end_time,
          all_day: event.all_day,
          status: event.status,
          organizer_email: event.organizer_email,
          attendees: event.attendees,
          meeting_url: event.meeting_url,
          provider: config.provider,
        }, { onConflict: "user_id,external_id,provider" });
      }

      return new Response(JSON.stringify({
        synced: events.length,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error) {
    console.error("email-intelligence error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// --- Token Refresh ---
async function refreshToken(adminClient: any, config: any) {
  const isGoogle = config.provider === "google";
  const tokenUrl = isGoogle
    ? "https://oauth2.googleapis.com/token"
    : "https://login.microsoftonline.com/common/oauth2/v2.0/token";

  const body: Record<string, string> = {
    refresh_token: config.refresh_token,
    client_id: Deno.env.get(isGoogle ? "GOOGLE_CLIENT_ID" : "MICROSOFT_CLIENT_ID")!,
    client_secret: Deno.env.get(isGoogle ? "GOOGLE_CLIENT_SECRET" : "MICROSOFT_CLIENT_SECRET")!,
    grant_type: "refresh_token",
  };

  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
  });
  const tokens = await res.json();

  if (tokens.error) {
    await adminClient.from("email_sync_config").update({
      sync_status: "error",
      error_message: `Token refresh failed: ${tokens.error_description || tokens.error}`,
    }).eq("id", config.id);
    throw new Error("Token refresh failed");
  }

  await adminClient.from("email_sync_config").update({
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || config.refresh_token,
    token_expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
    error_message: null,
  }).eq("id", config.id);

  config.access_token = tokens.access_token;
}

// --- Gmail Fetch ---
async function fetchGmailMessages(config: any, mode: string, days: number) {
  const after = mode === "backfill"
    ? Math.floor(Date.now() / 1000 - days * 86400)
    : Math.floor(Date.now() / 1000 - days * 86400);

  const query = `after:${after}`;
  const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}&maxResults=50`;

  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${config.access_token}` },
  });
  const listData = await listRes.json();

  if (!listData.messages?.length) return [];

  const emails: any[] = [];
  // Fetch details in parallel (max 10 at a time)
  const ids = listData.messages.slice(0, 50);
  
  for (let i = 0; i < ids.length; i += 10) {
    const batch = ids.slice(i, i + 10);
    const details = await Promise.all(
      batch.map(async (msg: any) => {
        const res = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
          { headers: { Authorization: `Bearer ${config.access_token}` } }
        );
        return res.json();
      })
    );

    for (const detail of details) {
      const headers = detail.payload?.headers || [];
      const from = headers.find((h: any) => h.name === "From")?.value || "";
      const subject = headers.find((h: any) => h.name === "Subject")?.value || "";
      const date = headers.find((h: any) => h.name === "Date")?.value;

      // Parse "Name <email>" format
      const fromMatch = from.match(/^(?:"?([^"]*)"?\s*)?<?([^>]+)>?$/);
      const senderName = fromMatch?.[1]?.trim() || fromMatch?.[2] || from;
      const senderEmail = fromMatch?.[2] || from;

      emails.push({
        external_id: detail.id,
        thread_id: detail.threadId,
        subject,
        sender_name: senderName,
        sender_email: senderEmail,
        snippet: detail.snippet || "",
        received_at: date ? new Date(date).toISOString() : new Date().toISOString(),
      });
    }
  }

  return emails;
}

// --- Outlook Fetch ---
async function fetchOutlookMessages(config: any, mode: string, days: number) {
  const after = new Date(Date.now() - days * 86400 * 1000).toISOString();
  const url = `https://graph.microsoft.com/v1.0/me/messages?$filter=receivedDateTime ge ${after}&$top=50&$select=id,subject,from,receivedDateTime,bodyPreview,conversationId&$orderby=receivedDateTime desc`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.access_token}` },
  });
  const data = await res.json();

  if (!data.value?.length) return [];

  return data.value.map((msg: any) => ({
    external_id: msg.id,
    thread_id: msg.conversationId,
    subject: msg.subject || "",
    sender_name: msg.from?.emailAddress?.name || "",
    sender_email: msg.from?.emailAddress?.address || "",
    snippet: msg.bodyPreview || "",
    received_at: msg.receivedDateTime,
  }));
}

// --- AI Triage ---
async function triageEmails(emails: any[]) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    // Fallback: rule-based triage
    return emails.map(e => ({
      external_id: e.external_id,
      priority: "medium",
      category: "general",
      summary: e.snippet?.slice(0, 100) || "",
      action_required: false,
      suggested_action: null,
    }));
  }

  const emailList = emails.map((e, i) => 
    `[${i}] From: ${e.sender_name} <${e.sender_email}>\nSubject: ${e.subject}\nPreview: ${e.snippet?.slice(0, 200)}`
  ).join("\n\n");

  try {
    const res = await fetch(AI_GATEWAY, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are an email triage assistant for a busy healthcare technology executive. Classify each email.

Rules:
- HIGH priority: Direct business opportunities, investor/partner messages, urgent deadlines, meeting requests from important contacts, action items with deadlines
- MEDIUM priority: Industry news relevant to their work, follow-ups, informational emails from known contacts  
- LOW priority: Marketing, newsletters, automated notifications, spam-like content, social media notifications

For each email, return a JSON array with objects containing:
- index: the email index number
- priority: "high" | "medium" | "low"
- category: one of "business", "meeting", "follow_up", "newsletter", "notification", "personal", "finance", "general"
- summary: 1-sentence summary (max 80 chars)
- action_required: boolean
- suggested_action: brief action suggestion or null

Return ONLY the JSON array, no other text.`,
          },
          { role: "user", content: emailList },
        ],
        temperature: 0.1,
      }),
    });

    if (!res.ok) {
      console.error("AI triage failed:", res.status);
      return emails.map(e => ({
        external_id: e.external_id,
        priority: "medium",
        category: "general",
        summary: e.snippet?.slice(0, 100) || "",
        action_required: false,
        suggested_action: null,
      }));
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "[]";
    
    // Parse JSON from response (may be wrapped in markdown code block)
    const jsonStr = content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const results = JSON.parse(jsonStr);

    return results.map((r: any) => ({
      external_id: emails[r.index]?.external_id,
      priority: r.priority || "medium",
      category: r.category || "general",
      summary: r.summary || "",
      action_required: r.action_required || false,
      suggested_action: r.suggested_action || null,
    })).filter((r: any) => r.external_id);
  } catch (err) {
    console.error("AI triage parse error:", err);
    return emails.map(e => ({
      external_id: e.external_id,
      priority: "medium",
      category: "general",
      summary: e.snippet?.slice(0, 100) || "",
      action_required: false,
      suggested_action: null,
    }));
  }
}

// --- Google Calendar ---
async function fetchGoogleCalendar(config: any) {
  const now = new Date();
  const timeMin = new Date(now.getTime() - 7 * 86400000).toISOString();
  const timeMax = new Date(now.getTime() + 30 * 86400000).toISOString();

  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin}&timeMax=${timeMax}&singleEvents=true&orderBy=startTime&maxResults=100`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.access_token}` },
  });
  const data = await res.json();

  if (!data.items?.length) return [];

  return data.items.map((e: any) => ({
    external_id: e.id,
    title: e.summary || "",
    description: e.description || "",
    location: e.location || "",
    start_time: e.start?.dateTime || e.start?.date,
    end_time: e.end?.dateTime || e.end?.date,
    all_day: !e.start?.dateTime,
    status: e.status || "confirmed",
    organizer_email: e.organizer?.email || "",
    attendees: (e.attendees || []).map((a: any) => ({
      email: a.email,
      name: a.displayName || "",
      status: a.responseStatus || "",
    })),
    meeting_url: e.hangoutLink || e.conferenceData?.entryPoints?.[0]?.uri || "",
  }));
}

// --- Outlook Calendar ---
async function fetchOutlookCalendar(config: any) {
  const now = new Date();
  const startDateTime = new Date(now.getTime() - 7 * 86400000).toISOString();
  const endDateTime = new Date(now.getTime() + 30 * 86400000).toISOString();

  const url = `https://graph.microsoft.com/v1.0/me/calendarview?startDateTime=${startDateTime}&endDateTime=${endDateTime}&$top=100&$orderby=start/dateTime`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${config.access_token}` },
  });
  const data = await res.json();

  if (!data.value?.length) return [];

  return data.value.map((e: any) => ({
    external_id: e.id,
    title: e.subject || "",
    description: e.bodyPreview || "",
    location: e.location?.displayName || "",
    start_time: e.start?.dateTime ? `${e.start.dateTime}Z` : "",
    end_time: e.end?.dateTime ? `${e.end.dateTime}Z` : "",
    all_day: e.isAllDay || false,
    status: e.showAs || "confirmed",
    organizer_email: e.organizer?.emailAddress?.address || "",
    attendees: (e.attendees || []).map((a: any) => ({
      email: a.emailAddress?.address || "",
      name: a.emailAddress?.name || "",
      status: a.status?.response || "",
    })),
    meeting_url: e.onlineMeeting?.joinUrl || "",
  }));
}
