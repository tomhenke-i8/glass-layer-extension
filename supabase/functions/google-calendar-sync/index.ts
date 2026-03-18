import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const CALENDAR_SCOPES = [
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/userinfo.email",
];

async function getValidToken(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  clientId: string,
  clientSecret: string,
) {
  const { data: cred } = await supabase
    .from("agent_credentials")
    .select("*")
    .eq("user_id", userId)
    .eq("service_name", "google_calendar")
    .eq("is_active", true)
    .single();

  if (!cred) throw new Error("Google Calendar not connected. Please connect first.");

  // Check if token is expired (with 5 min buffer)
  const expiresAt = new Date(cred.token_expires_at || 0);
  if (expiresAt.getTime() - Date.now() < 5 * 60 * 1000) {
    if (!cred.refresh_token) {
      throw new Error("Token expired and no refresh token. Please reconnect Google Calendar.");
    }

    const refreshResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: cred.refresh_token,
        grant_type: "refresh_token",
      }),
    });

    const refreshed = await refreshResp.json();
    if (!refreshResp.ok || !refreshed.access_token) {
      throw new Error("Token refresh failed. Please reconnect Google Calendar.");
    }

    const newExpiry = new Date(Date.now() + (refreshed.expires_in || 3600) * 1000).toISOString();
    await supabase.from("agent_credentials").update({
      access_token: refreshed.access_token,
      token_expires_at: newExpiry,
      updated_at: new Date().toISOString(),
    }).eq("id", cred.id);

    return refreshed.access_token;
  }

  return cred.access_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID");
    const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET");

    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return new Response(JSON.stringify({
        error: "Google Calendar integration requires GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to be configured.",
      }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json();
    const { action } = body;

    // === AUTHORIZE: Start OAuth flow ===
    if (action === "authorize") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const redirectUri = body.redirect_uri || `${supabaseUrl}/functions/v1/google-calendar-sync`;
      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: "code",
        scope: CALENDAR_SCOPES.join(" "),
        access_type: "offline",
        prompt: "consent",
        state: JSON.stringify({ user_id: claims.claims.sub, action: "calendar_callback" }),
      });

      return new Response(JSON.stringify({
        auth_url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === CALLBACK: Exchange code for tokens ===
    if (action === "callback") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const userId = claims.claims.sub as string;

      const { code, redirect_uri } = body;
      if (!code) {
        return new Response(JSON.stringify({ error: "Authorization code required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const callbackUri = redirect_uri || `${supabaseUrl}/functions/v1/google-calendar-sync`;
      const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          code,
          grant_type: "authorization_code",
          redirect_uri: callbackUri,
        }),
      });

      const tokens = await tokenResp.json();
      if (!tokenResp.ok || !tokens.access_token) {
        return new Response(JSON.stringify({
          error: "Failed to exchange code",
          details: tokens.error_description || tokens.error,
        }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Get user email for label
      const userInfoResp = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const userInfo = await userInfoResp.json();

      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();

      await supabase.from("agent_credentials").upsert({
        user_id: userId,
        service_name: "google_calendar",
        service_label: `Google Calendar — ${userInfo.email}`,
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || null,
        token_expires_at: expiresAt,
        scopes: ["calendar.readonly", "calendar.events"],
        is_active: true,
        metadata: { email: userInfo.email, name: userInfo.name, picture: userInfo.picture },
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,service_name", ignoreDuplicates: false });

      return new Response(JSON.stringify({
        success: true,
        email: userInfo.email,
        name: userInfo.name,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === LIST-EVENTS: Fetch events for a date range ===
    if (action === "list-events") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const userId = claims.claims.sub as string;

      const { time_min, time_max } = body;
      const accessToken = await getValidToken(supabase, userId, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);

      const params = new URLSearchParams({
        timeMin: time_min || new Date().toISOString(),
        timeMax: time_max || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "100",
      });

      const calResp = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );

      if (!calResp.ok) {
        const err = await calResp.text();
        throw new Error(`Google Calendar API error [${calResp.status}]: ${err}`);
      }

      const calData = await calResp.json();
      const events = (calData.items || []).map((e: any) => ({
        id: e.id,
        summary: e.summary || "(No title)",
        start: e.start?.dateTime || e.start?.date,
        end: e.end?.dateTime || e.end?.date,
        attendees: (e.attendees || []).map((a: any) => a.email),
        location: e.location || null,
        htmlLink: e.htmlLink,
      }));

      return new Response(JSON.stringify({ events }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === CHECK-CONFLICTS: Check if a user has conflicts (public, uses user_id param) ===
    if (action === "check-conflicts") {
      const { user_id, time_min, time_max } = body;
      if (!user_id || !time_min || !time_max) {
        return new Response(JSON.stringify({ error: "user_id, time_min, time_max required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check if user has calendar connected
      const { data: cred } = await supabase
        .from("agent_credentials")
        .select("id")
        .eq("user_id", user_id)
        .eq("service_name", "google_calendar")
        .eq("is_active", true)
        .maybeSingle();

      if (!cred) {
        // No calendar connected — return empty (no conflict data)
        return new Response(JSON.stringify({ busy_slots: [], calendar_connected: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const accessToken = await getValidToken(supabase, user_id, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);

      const params = new URLSearchParams({
        timeMin: time_min,
        timeMax: time_max,
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "100",
      });

      const calResp = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );

      if (!calResp.ok) {
        console.error("Calendar API error during conflict check:", await calResp.text());
        return new Response(JSON.stringify({ busy_slots: [], calendar_connected: true, error: "Failed to fetch calendar" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const calData = await calResp.json();
      const busySlots = (calData.items || [])
        .filter((e: any) => e.status !== "cancelled")
        .map((e: any) => ({
          start: e.start?.dateTime || e.start?.date,
          end: e.end?.dateTime || e.end?.date,
        }));

      return new Response(JSON.stringify({ busy_slots: busySlots, calendar_connected: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === CREATE-EVENT: Create a calendar event ===
    if (action === "create-event") {
      const { user_id, summary, description, start_time, end_time, attendees } = body;
      if (!user_id || !start_time || !end_time) {
        return new Response(JSON.stringify({ error: "user_id, start_time, end_time required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check if user has calendar connected
      const { data: cred } = await supabase
        .from("agent_credentials")
        .select("id")
        .eq("user_id", user_id)
        .eq("service_name", "google_calendar")
        .eq("is_active", true)
        .maybeSingle();

      if (!cred) {
        return new Response(JSON.stringify({ created: false, reason: "No calendar connected" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const accessToken = await getValidToken(supabase, user_id, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);

      const event = {
        summary: summary || "Meeting (via Glass AI)",
        description: description || "Booked via Glass AI Scheduling",
        start: { dateTime: start_time, timeZone: "UTC" },
        end: { dateTime: end_time, timeZone: "UTC" },
        attendees: (attendees || []).map((email: string) => ({ email })),
        reminders: { useDefault: true },
      };

      const createResp = await fetch(
        "https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=all",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(event),
        },
      );

      if (!createResp.ok) {
        const err = await createResp.text();
        throw new Error(`Failed to create calendar event [${createResp.status}]: ${err}`);
      }

      const created = await createResp.json();
      return new Response(JSON.stringify({
        created: true,
        event_id: created.id,
        html_link: created.htmlLink,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === STATUS: Check if calendar is connected ===
    if (action === "status") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: cred } = await supabase
        .from("agent_credentials")
        .select("service_label, metadata, updated_at")
        .eq("user_id", claims.claims.sub)
        .eq("service_name", "google_calendar")
        .eq("is_active", true)
        .maybeSingle();

      return new Response(JSON.stringify({
        connected: !!cred,
        email: (cred?.metadata as any)?.email || null,
        label: cred?.service_label || null,
        updated_at: cred?.updated_at || null,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // === DISCONNECT ===
    if (action === "disconnect") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader?.startsWith("Bearer ")) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
      if (claimsErr || !claims?.claims?.sub) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.from("agent_credentials")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("user_id", claims.claims.sub)
        .eq("service_name", "google_calendar");

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      error: "Invalid action. Use: authorize, callback, list-events, check-conflicts, create-event, status, disconnect",
    }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (error: unknown) {
    console.error("google-calendar-sync error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
