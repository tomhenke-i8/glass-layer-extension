import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ECOSYSTEM_URL = "https://ymfmhegglhbibszrnhug.supabase.co";

type JsonRecord = Record<string, unknown>;

async function callEcosystem(functionName: string, payload: JsonRecord) {
  const ecosystemApiKey = Deno.env.get("VTB_API_KEY");
  const headers: HeadersInit = { "Content-Type": "application/json" };

  if (ecosystemApiKey) {
    headers["apikey"] = ecosystemApiKey;
    headers["Authorization"] = `Bearer ${ecosystemApiKey}`;
  }

  const response = await fetch(`${ECOSYSTEM_URL}/functions/v1/${functionName}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });

  const text = await response.text();
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // keep raw text
  }

  if (!response.ok) {
    throw new Error(
      `Ecosystem OAuth failed (${functionName}) [${response.status}]: ${typeof parsed === "string" ? parsed : JSON.stringify(parsed)}`,
    );
  }

  return parsed as JsonRecord;
}

async function upsertEmailConnection(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  email: string,
) {
  const { data: existingConn } = await supabase
    .from("user_email_connections")
    .select("id")
    .eq("user_id", userId)
    .eq("email_address", email)
    .maybeSingle();

  if (existingConn) {
    await supabase
      .from("user_email_connections")
      .update({
        provider: "gmail_oauth",
        label: "Gmail (OAuth)",
        is_active: true,
        last_verified_at: new Date().toISOString(),
      })
      .eq("id", existingConn.id);
    return;
  }

  const { data: anyConn } = await supabase
    .from("user_email_connections")
    .select("id")
    .eq("user_id", userId)
    .limit(1);

  await supabase.from("user_email_connections").insert({
    user_id: userId,
    provider: "gmail_oauth",
    label: "Gmail (OAuth)",
    email_address: email,
    smtp_host: null,
    smtp_port: null,
    smtp_username: email,
    smtp_password_encrypted: null,
    is_default: !anyConn || anyConn.length === 0,
    is_active: true,
    last_verified_at: new Date().toISOString(),
  });
}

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
    const hasLocalGoogleConfig = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action, redirect_uri, code, state } = body;

    if (action === "authorize") {
      const callbackUri = redirect_uri || `${supabaseUrl}/functions/v1/gmail-oauth-callback`;

      if (!hasLocalGoogleConfig) {
        const ecosystemStart = await callEcosystem("google-oauth-start", {
          redirectUri: callbackUri,
          userId: user.id,
        });

        const authUrl = ecosystemStart.authUrl;
        if (typeof authUrl !== "string" || !authUrl) {
          throw new Error("Ecosystem did not return an auth URL");
        }

        return new Response(JSON.stringify({ auth_url: authUrl, mode: "ecosystem" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const scopes = [
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/userinfo.profile",
      ];

      const params = new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID!,
        redirect_uri: callbackUri,
        response_type: "code",
        scope: scopes.join(" "),
        access_type: "offline",
        prompt: "consent",
        state: JSON.stringify({ user_id: user.id }),
      });

      return new Response(JSON.stringify({
        auth_url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
        mode: "local",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "callback") {
      if (!code) {
        return new Response(JSON.stringify({ error: "Authorization code required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!hasLocalGoogleConfig) {
        if (!state) {
          return new Response(JSON.stringify({ error: "Missing OAuth state from callback" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const ecosystemCallback = await callEcosystem("google-oauth-callback", {
          code,
          state,
        });

        const email = ecosystemCallback.email;
        if (!ecosystemCallback.success || typeof email !== "string") {
          throw new Error("Ecosystem OAuth callback did not complete successfully");
        }

        await upsertEmailConnection(supabase, user.id, email);

        return new Response(JSON.stringify({ success: true, email, mode: "ecosystem" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const callbackUri = redirect_uri || `${supabaseUrl}/functions/v1/gmail-oauth-callback`;

      const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: GOOGLE_CLIENT_ID!,
          client_secret: GOOGLE_CLIENT_SECRET!,
          code,
          grant_type: "authorization_code",
          redirect_uri: callbackUri,
        }),
      });

      const tokens = await tokenResp.json();
      if (!tokenResp.ok || !tokens.access_token) {
        return new Response(JSON.stringify({
          error: "Failed to exchange authorization code",
          details: tokens.error_description || tokens.error,
        }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const userInfoResp = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      const userInfo = await userInfoResp.json();

      const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000).toISOString();

      await supabase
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
        });

      await upsertEmailConnection(supabase, user.id, userInfo.email);

      return new Response(JSON.stringify({
        success: true,
        email: userInfo.email,
        name: userInfo.name,
        mode: "local",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "refresh") {
      if (!hasLocalGoogleConfig) {
        return new Response(JSON.stringify({ error: "Refresh is managed by the ecosystem OAuth service" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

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
          client_id: GOOGLE_CLIENT_ID!,
          client_secret: GOOGLE_CLIENT_SECRET!,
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

      return new Response(JSON.stringify({ success: true, expires_at: newExpiry }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "revoke") {
      await supabase
        .from("agent_credentials")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("service_name", "gmail");

      await supabase
        .from("user_email_connections")
        .update({ is_active: false })
        .eq("user_id", user.id)
        .eq("provider", "gmail_oauth");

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
