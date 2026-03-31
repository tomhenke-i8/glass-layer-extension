import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const MICROSOFT_TOKEN_URL = "https://login.microsoftonline.com/common/oauth2/v2.0/token";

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

    const { action, provider, code, redirect_uri } = await req.json();

    // Action: get_auth_url — return the OAuth URL for the provider
    if (action === "get_auth_url") {
      if (provider === "google") {
        const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
        if (!clientId) throw new Error("Google OAuth not configured");

        const scopes = [
          "https://www.googleapis.com/auth/gmail.readonly",
          "https://www.googleapis.com/auth/gmail.send",
          "https://www.googleapis.com/auth/calendar.readonly",
          "https://www.googleapis.com/auth/userinfo.email",
          "https://www.googleapis.com/auth/userinfo.profile",
        ].join(" ");

        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri,
          response_type: "code",
          scope: scopes,
          access_type: "offline",
          prompt: "consent",
          state: JSON.stringify({ provider: "google" }),
        });

        return new Response(JSON.stringify({
          url: `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      if (provider === "microsoft") {
        const clientId = Deno.env.get("MICROSOFT_CLIENT_ID");
        if (!clientId) throw new Error("Microsoft OAuth not configured");

        const scopes = [
          "https://graph.microsoft.com/Mail.Read",
          "https://graph.microsoft.com/Mail.Send",
          "https://graph.microsoft.com/Calendars.Read",
          "https://graph.microsoft.com/User.Read",
          "offline_access",
        ].join(" ");

        const params = new URLSearchParams({
          client_id: clientId,
          redirect_uri,
          response_type: "code",
          scope: scopes,
          state: JSON.stringify({ provider: "microsoft" }),
        });

        return new Response(JSON.stringify({
          url: `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      throw new Error(`Unsupported provider: ${provider}`);
    }

    // Action: exchange_code — exchange auth code for tokens and save config
    if (action === "exchange_code") {
      let tokens: any;
      let emailAddress: string;
      let displayName: string;

      if (provider === "google") {
        const clientId = Deno.env.get("GOOGLE_CLIENT_ID")!;
        const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET")!;

        // Exchange code for tokens
        const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri,
            grant_type: "authorization_code",
          }),
        });
        tokens = await tokenRes.json();
        if (tokens.error) throw new Error(`Google token error: ${tokens.error_description || tokens.error}`);

        // Get user info
        const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        const userInfo = await userRes.json();
        emailAddress = userInfo.email;
        displayName = userInfo.name || userInfo.email;

      } else if (provider === "microsoft") {
        const clientId = Deno.env.get("MICROSOFT_CLIENT_ID")!;
        const clientSecret = Deno.env.get("MICROSOFT_CLIENT_SECRET")!;

        const tokenRes = await fetch(MICROSOFT_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri,
            grant_type: "authorization_code",
          }),
        });
        tokens = await tokenRes.json();
        if (tokens.error) throw new Error(`Microsoft token error: ${tokens.error_description || tokens.error}`);

        // Get user info from Graph
        const userRes = await fetch("https://graph.microsoft.com/v1.0/me", {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        const userInfo = await userRes.json();
        emailAddress = userInfo.mail || userInfo.userPrincipalName;
        displayName = userInfo.displayName || emailAddress;

      } else {
        throw new Error(`Unsupported provider: ${provider}`);
      }

      // Save to email_sync_config using service role for token storage
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { data: config, error: upsertError } = await adminClient
        .from("email_sync_config")
        .upsert({
          user_id: user.id,
          provider,
          email_address: emailAddress,
          display_name: displayName,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || null,
          token_expires_at: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000).toISOString()
            : null,
          scopes: tokens.scope ? tokens.scope.split(" ") : [],
          sync_status: "connected",
          error_message: null,
        }, { onConflict: "user_id,email_address" })
        .select()
        .single();

      if (upsertError) throw new Error(`Failed to save config: ${upsertError.message}`);

      return new Response(JSON.stringify({
        success: true,
        email: emailAddress,
        display_name: displayName,
        provider,
        config_id: config.id,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Action: refresh_token — refresh an expired token
    if (action === "refresh_token") {
      const { config_id } = await req.json();
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const { data: config } = await adminClient
        .from("email_sync_config")
        .select("*")
        .eq("id", config_id)
        .eq("user_id", user.id)
        .single();

      if (!config) throw new Error("Config not found");

      let tokens: any;
      if (config.provider === "google") {
        const res = await fetch(GOOGLE_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            refresh_token: config.refresh_token,
            client_id: Deno.env.get("GOOGLE_CLIENT_ID")!,
            client_secret: Deno.env.get("GOOGLE_CLIENT_SECRET")!,
            grant_type: "refresh_token",
          }),
        });
        tokens = await res.json();
      } else {
        const res = await fetch(MICROSOFT_TOKEN_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            refresh_token: config.refresh_token,
            client_id: Deno.env.get("MICROSOFT_CLIENT_ID")!,
            client_secret: Deno.env.get("MICROSOFT_CLIENT_SECRET")!,
            grant_type: "refresh_token",
          }),
        });
        tokens = await res.json();
      }

      if (tokens.error) throw new Error(`Refresh failed: ${tokens.error_description || tokens.error}`);

      await adminClient
        .from("email_sync_config")
        .update({
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || config.refresh_token,
          token_expires_at: new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString(),
          error_message: null,
        })
        .eq("id", config_id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: disconnect — remove a connected account
    if (action === "disconnect") {
      const { config_id } = await req.json();
      const adminClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      await adminClient
        .from("email_sync_config")
        .delete()
        .eq("id", config_id)
        .eq("user_id", user.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: list — get all connected accounts
    if (action === "list") {
      const { data: configs } = await supabase
        .from("email_sync_config")
        .select("id, provider, email_address, display_name, sync_status, last_sync_at, is_default_send, error_message")
        .eq("user_id", user.id)
        .order("created_at");

      return new Response(JSON.stringify({ configs: configs || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error) {
    console.error("email-connect error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
