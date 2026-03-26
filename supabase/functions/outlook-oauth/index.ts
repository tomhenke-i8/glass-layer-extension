import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MICROSOFT_AUTH_URL = "https://login.microsoftonline.com/common/oauth2/v2.0";
const SCOPES = "openid email profile offline_access Mail.Read";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const clientId = Deno.env.get("MICROSOFT_CLIENT_ID");
    const clientSecret = Deno.env.get("MICROSOFT_CLIENT_SECRET");

    if (!clientId || !clientSecret) {
      return new Response(
        JSON.stringify({ error: "Microsoft OAuth not configured. Add MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { action, code, redirect_uri, state } = await req.json();

    if (action === "authorize") {
      const params = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri,
        scope: SCOPES,
        response_mode: "query",
        state: state || "outlook_connect",
        prompt: "consent",
      });

      return new Response(
        JSON.stringify({ auth_url: `${MICROSOFT_AUTH_URL}/authorize?${params}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "callback") {
      // Exchange code for tokens
      const tokenRes = await fetch(`${MICROSOFT_AUTH_URL}/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri,
          grant_type: "authorization_code",
          scope: SCOPES,
        }),
      });

      const tokens = await tokenRes.json();
      if (tokens.error) {
        return new Response(
          JSON.stringify({ error: tokens.error_description || tokens.error }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Get user email from Graph API
      const profileRes = await fetch("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const profile = await profileRes.json();
      const email = profile.mail || profile.userPrincipalName;

      // Get the authenticated user from the auth header
      const authHeader = req.headers.get("authorization");
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      let userId: string;
      if (authHeader) {
        const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
        if (!user) throw new Error("Not authenticated");
        userId = user.id;
      } else {
        throw new Error("Authorization header required");
      }

      // Upsert connection
      const expiresAt = tokens.expires_in
        ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
        : null;

      const { error: upsertErr } = await supabase
        .from("outlook_connections")
        .upsert({
          user_id: userId,
          email_address: email,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || null,
          token_expires_at: expiresAt,
          sync_status: "connected",
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,email_address" });

      if (upsertErr) throw upsertErr;

      return new Response(
        JSON.stringify({ success: true, email }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "refresh") {
      // Refresh an expired token
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const authHeader = req.headers.get("authorization");
      const { data: { user } } = await supabase.auth.getUser(authHeader?.replace("Bearer ", "") || "");
      if (!user) throw new Error("Not authenticated");

      const { data: conn } = await supabase
        .from("outlook_connections")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (!conn?.refresh_token) {
        return new Response(
          JSON.stringify({ error: "No refresh token available. Please reconnect." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const tokenRes = await fetch(`${MICROSOFT_AUTH_URL}/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: conn.refresh_token,
          grant_type: "refresh_token",
          scope: SCOPES,
        }),
      });

      const tokens = await tokenRes.json();
      if (tokens.error) throw new Error(tokens.error_description || tokens.error);

      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();

      await supabase
        .from("outlook_connections")
        .update({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || conn.refresh_token,
          token_expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", conn.id);

      return new Response(
        JSON.stringify({ success: true, access_token: tokens.access_token }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Use: authorize, callback, refresh" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
