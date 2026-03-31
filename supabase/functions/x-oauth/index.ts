import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function percentEncode(str: string): string {
  return encodeURIComponent(str)
    .replace(/!/g, "%21")
    .replace(/\*/g, "%2A")
    .replace(/'/g, "%27")
    .replace(/\(/g, "%28")
    .replace(/\)/g, "%29");
}

async function hmacSha1(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function generateOAuthParams(
  method: string,
  url: string,
  extraParams: Record<string, string>,
  consumerKey: string,
  consumerSecret: string,
  tokenSecret: string = "",
  token?: string,
): Promise<Record<string, string>> {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomUUID().replace(/-/g, ""),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_version: "1.0",
  };
  if (token) oauthParams.oauth_token = token;

  const allParams = { ...oauthParams, ...extraParams };
  const sortedKeys = Object.keys(allParams).sort();
  const paramString = sortedKeys.map(k => `${percentEncode(k)}=${percentEncode(allParams[k])}`).join("&");
  const baseString = `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(paramString)}`;
  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(tokenSecret)}`;
  const signature = await hmacSha1(signingKey, baseString);

  oauthParams.oauth_signature = signature;
  return oauthParams;
}

function buildAuthHeader(params: Record<string, string>): string {
  return "OAuth " + Object.keys(params).sort()
    .map(k => `${percentEncode(k)}="${percentEncode(params[k])}"`)
    .join(", ");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const consumerKey = Deno.env.get("TWITTER_CONSUMER_KEY");
    const consumerSecret = Deno.env.get("TWITTER_CONSUMER_SECRET");
    if (!consumerKey || !consumerSecret) {
      throw new Error("X API credentials not configured");
    }

    const { action, oauth_token, oauth_verifier, callback_url } = await req.json();

    // Authenticate the user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    // === ACTION: request_token ===
    // Step 1 of OAuth 1.0a: Get a request token and return auth URL
    if (action === "request_token") {
      const requestTokenUrl = "https://api.x.com/oauth/request_token";
      const cbUrl = callback_url || "https://glassai.dev/social-copilot";

      const oauthParams = await generateOAuthParams(
        "POST", requestTokenUrl,
        { oauth_callback: cbUrl },
        consumerKey, consumerSecret
      );
      oauthParams.oauth_callback = cbUrl;

      const res = await fetch(requestTokenUrl, {
        method: "POST",
        headers: { Authorization: buildAuthHeader(oauthParams) },
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Request token failed [${res.status}]: ${body}`);
      }

      const responseText = await res.text();
      const params = new URLSearchParams(responseText);
      const oauthToken = params.get("oauth_token");
      const oauthTokenSecret = params.get("oauth_token_secret");

      if (!oauthToken) throw new Error("No oauth_token in response");

      // Store the token secret temporarily (needed for step 3)
      const serviceSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      // Clean up any previous temp tokens, then insert fresh
      await serviceSupabase.from("behavioral_memory")
        .delete()
        .eq("user_id", userId)
        .eq("type", "x_oauth_temp");
      await serviceSupabase.from("behavioral_memory").insert({
        user_id: userId,
        type: "x_oauth_temp",
        value: oauthTokenSecret || "",
        context: oauthToken,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      }).throwOnError();

      return new Response(JSON.stringify({
        auth_url: `https://api.x.com/oauth/authorize?oauth_token=${oauthToken}`,
        oauth_token: oauthToken,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === ACTION: exchange_token ===
    // Step 3 of OAuth 1.0a: Exchange verifier for access token
    if (action === "exchange_token") {
      if (!oauth_token || !oauth_verifier) {
        throw new Error("oauth_token and oauth_verifier are required");
      }

      // Retrieve the stored token secret
      const serviceSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { data: tempData } = await serviceSupabase
        .from("behavioral_memory")
        .select("value")
        .eq("user_id", userId)
        .eq("type", "x_oauth_temp")
        .eq("context", oauth_token)
        .single();

      const tokenSecret = tempData?.value || "";

      const accessTokenUrl = "https://api.x.com/oauth/access_token";
      const oauthParams = await generateOAuthParams(
        "POST", accessTokenUrl,
        { oauth_verifier },
        consumerKey, consumerSecret,
        tokenSecret, oauth_token
      );

      const res = await fetch(accessTokenUrl, {
        method: "POST",
        headers: {
          Authorization: buildAuthHeader(oauthParams),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: `oauth_verifier=${percentEncode(oauth_verifier)}`,
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Access token exchange failed [${res.status}]: ${body}`);
      }

      const responseText = await res.text();
      const params = new URLSearchParams(responseText);
      const accessToken = params.get("oauth_token")!;
      const accessTokenSecret = params.get("oauth_token_secret")!;
      const screenName = params.get("screen_name") || "";
      const xUserId = params.get("user_id") || "";

      // Store credentials securely in agent_credentials
      const credentialPayload = {
        service_label: `@${screenName}`,
        access_token: accessToken,
        refresh_token: accessTokenSecret,
        scopes: ["read", "write", "dm"],
        metadata: { screen_name: screenName, x_user_id: xUserId },
        is_active: true,
        updated_at: new Date().toISOString(),
      };

      const { data: existingCredentials, error: existingCredsError } = await serviceSupabase
        .from("agent_credentials")
        .select("id")
        .eq("user_id", userId)
        .eq("service_name", "x_twitter")
        .limit(1);

      if (existingCredsError) throw existingCredsError;

      if (existingCredentials && existingCredentials.length > 0) {
        await serviceSupabase
          .from("agent_credentials")
          .update(credentialPayload)
          .eq("user_id", userId)
          .eq("service_name", "x_twitter")
          .throwOnError();
      } else {
        await serviceSupabase
          .from("agent_credentials")
          .insert({
            user_id: userId,
            service_name: "x_twitter",
            ...credentialPayload,
          })
          .throwOnError();
      }

      // Clean up temp token
      await serviceSupabase
        .from("behavioral_memory")
        .delete()
        .eq("user_id", userId)
        .eq("type", "x_oauth_temp");

      return new Response(JSON.stringify({
        success: true,
        screen_name: screenName,
        x_user_id: xUserId,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === ACTION: get_credentials ===
    // Check if user has stored X credentials
    if (action === "get_credentials") {
      const serviceSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      const { data } = await serviceSupabase
        .from("agent_credentials")
        .select("service_label, metadata, is_active, updated_at")
        .eq("user_id", userId)
        .eq("service_name", "x_twitter")
        .eq("is_active", true)
        .single();

      return new Response(JSON.stringify({
        connected: !!data,
        screen_name: data?.metadata?.screen_name || null,
        label: data?.service_label || null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // === ACTION: disconnect ===
    if (action === "disconnect") {
      const serviceSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
      await serviceSupabase
        .from("agent_credentials")
        .update({ is_active: false })
        .eq("user_id", userId)
        .eq("service_name", "x_twitter");

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: unknown) {
    console.error("x-oauth error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
