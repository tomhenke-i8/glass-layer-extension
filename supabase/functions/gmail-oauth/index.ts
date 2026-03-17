import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/**
 * Gmail OAuth Handler
 * 
 * Actions:
 *   - "authorize"  → returns Google OAuth consent URL
 *   - "callback"   → exchanges code for tokens, stores in agent_credentials
 *   - "refresh"    → refreshes an expired access token
 *   - "revoke"     → removes stored credentials
 */

serve(async (req: Request) => {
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
        error: "Google OAuth not configured. Contact support.",
      }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action, redirect_uri, code, credential_id } = body;

    // ─── AUTHORIZE: Generate Google consent URL ───
    if (action === "authorize") {
      const callbackUri = redirect_uri || `${supabaseUrl}/functions/v1/gmail-oauth-callback`;
      
      const scopes = [
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/userinfo.profile",
      ];

      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: callbackUri,
        response_type: "code",
        scope: scopes.join(" "),
        access_type: "offline",
        prompt: "consent",
        state: JSON.stringify({ user_id: user.id }),
      });

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

      return new Response(JSON.stringify({ auth_url: authUrl }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── CALLBACK: Exchange code for tokens ───
    if (action === "callback") {
      if (!code) {
        return new Response(JSON.stringify({ error: "Authorization code required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const callbackUri = redirect_uri || `${supabaseUrl}/functions/v1/gmail-oauth-callback`;

      // Exchange code for tokens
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
        console.error("Token exchange failed:", tokens);
        return new Response(JSON.stringify({
          error: "Failed to exchange authorization code",
          details: tokens.error_description || tokens.error,
        }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get user info from Google
      const userInfoResp = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const userInfo = await userInfoResp.json();

      // Calculate token expiry
      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();

      // Upsert into agent_credentials
      const { data: cred, error: credErr } = await supabase
        .from("agent_credentials")
        .upsert({
          user_id: user.id,
          service_name: "gmail",
          service_label: `Gmail — ${userInfo.email}`,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || null,
          token_expires_at: expiresAt,
          scopes: ["gmail.send", "gmail.readonly"],
          is_active: true,
          metadata: {
            email: userInfo.email,
            name: userInfo.name,
            picture: userInfo.picture,
          },
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "user_id,service_name",
          ignoreDuplicates: false,
        })
        .select()
        .single();

      if (credErr) {
        // If upsert fails due to no unique constraint, try insert/update manually
        const { data: existing } = await supabase
          .from("agent_credentials")
          .select("id")
          .eq("user_id", user.id)
          .eq("service_name", "gmail")
          .maybeSingle();

        if (existing) {
          await supabase.from("agent_credentials").update({
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || null,
            token_expires_at: expiresAt,
            service_label: `Gmail — ${userInfo.email}`,
            scopes: ["gmail.send", "gmail.readonly"],
            is_active: true,
            metadata: {
              email: userInfo.email,
              name: userInfo.name,
              picture: userInfo.picture,
            },
            updated_at: new Date().toISOString(),
          }).eq("id", existing.id);
        } else {
          await supabase.from("agent_credentials").insert({
            user_id: user.id,
            service_name: "gmail",
            service_label: `Gmail — ${userInfo.email}`,
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token || null,
            token_expires_at: expiresAt,
            scopes: ["gmail.send", "gmail.readonly"],
            is_active: true,
            metadata: {
              email: userInfo.email,
              name: userInfo.name,
              picture: userInfo.picture,
            },
          });
        }
      }

      // Also upsert into user_email_connections for the email manager UI
      const { data: existingConn } = await supabase
        .from("user_email_connections")
        .select("id")
        .eq("user_id", user.id)
        .eq("email_address", userInfo.email)
        .maybeSingle();

      if (existingConn) {
        await supabase.from("user_email_connections").update({
          provider: "gmail_oauth",
          label: "Gmail (OAuth)",
          is_active: true,
          last_verified_at: new Date().toISOString(),
        }).eq("id", existingConn.id);
      } else {
        const { data: anyConn } = await supabase
          .from("user_email_connections")
          .select("id")
          .eq("user_id", user.id)
          .limit(1);

        await supabase.from("user_email_connections").insert({
          user_id: user.id,
          provider: "gmail_oauth",
          label: "Gmail (OAuth)",
          email_address: userInfo.email,
          smtp_host: null,
          smtp_port: null,
          smtp_username: userInfo.email,
          smtp_password_encrypted: null,
          is_default: !anyConn || anyConn.length === 0,
          is_active: true,
          last_verified_at: new Date().toISOString(),
        });
      }

      return new Response(JSON.stringify({
        success: true,
        email: userInfo.email,
        name: userInfo.name,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── REFRESH: Refresh an expired access token ───
    if (action === "refresh") {
      const { data: cred } = await supabase
        .from("agent_credentials")
        .select("*")
        .eq("user_id", user.id)
        .eq("service_name", "gmail")
        .eq("is_active", true)
        .single();

      if (!cred?.refresh_token) {
        return new Response(JSON.stringify({ error: "No refresh token found. Re-authorize Gmail." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const refreshResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          refresh_token: cred.refresh_token,
          grant_type: "refresh_token",
        }),
      });

      const refreshed = await refreshResp.json();

      if (!refreshResp.ok || !refreshed.access_token) {
        return new Response(JSON.stringify({
          error: "Token refresh failed",
          details: refreshed.error_description || refreshed.error,
        }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const newExpiry = new Date(Date.now() + (refreshed.expires_in || 3600) * 1000).toISOString();

      await supabase.from("agent_credentials").update({
        access_token: refreshed.access_token,
        token_expires_at: newExpiry,
        updated_at: new Date().toISOString(),
      }).eq("id", cred.id);

      return new Response(JSON.stringify({
        success: true,
        expires_at: newExpiry,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── REVOKE: Remove Gmail credentials ───
    if (action === "revoke") {
      await supabase.from("agent_credentials")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("service_name", "gmail");

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({
      error: "Invalid action. Use: authorize, callback, refresh, revoke",
    }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("gmail-oauth error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
