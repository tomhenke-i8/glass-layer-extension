import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    "raw", encoder.encode(key),
    { name: "HMAC", hash: "SHA-1" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function generateOAuthHeader(
  method: string, url: string, params: Record<string, string>,
  consumerKey: string, consumerSecret: string,
  accessToken: string, accessTokenSecret: string
): Promise<string> {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomUUID().replace(/-/g, ""),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: "1.0",
  };
  const allParams = { ...oauthParams, ...params };
  const sortedKeys = Object.keys(allParams).sort();
  const paramString = sortedKeys.map(k => `${percentEncode(k)}=${percentEncode(allParams[k])}`).join("&");
  const baseString = `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(paramString)}`;
  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(accessTokenSecret)}`;
  const signature = await hmacSha1(signingKey, baseString);
  oauthParams["oauth_signature"] = signature;
  const headerParts = Object.keys(oauthParams).sort()
    .map(k => `${percentEncode(k)}="${percentEncode(oauthParams[k])}"`)
    .join(", ");
  return `OAuth ${headerParts}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const consumerKey = Deno.env.get("TWITTER_CONSUMER_KEY");
    const consumerSecret = Deno.env.get("TWITTER_CONSUMER_SECRET");
    const bearerToken = Deno.env.get("TWITTER_BEARER_TOKEN");

    if (!consumerKey || !consumerSecret || !bearerToken) {
      throw new Error("X API credentials not configured");
    }

    const body = await req.json();
    const { action } = body;
    let access_token = body.access_token;
    let access_token_secret = body.access_token_secret;

    // Load stored credentials if not provided
    if (!access_token || !access_token_secret) {
      const authHeader = req.headers.get("Authorization");
      if (authHeader?.startsWith("Bearer ")) {
        const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: authHeader } },
        });
        const token = authHeader.replace("Bearer ", "");
        const { data: claimsData } = await supabase.auth.getClaims(token);
        if (claimsData?.claims?.sub) {
          const serviceSupabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
          const { data: cred } = await serviceSupabase
            .from("agent_credentials")
            .select("access_token, refresh_token")
            .eq("user_id", claimsData.claims.sub)
            .eq("service_name", "x_twitter")
            .eq("is_active", true)
            .single();
          if (cred) {
            access_token = cred.access_token;
            access_token_secret = cred.refresh_token;
          }
        }
      }
    }

    if (!access_token || !access_token_secret) {
      throw new Error("Not connected to X. Please connect your account first.");
    }

    const API_BASE = "https://api.x.com/2";

    // Helper: GET with OAuth 1.0a
    async function apiGetOAuth(url: string, params: Record<string, string> = {}) {
      const auth = await generateOAuthHeader(
        "GET", url, params,
        consumerKey!, consumerSecret!,
        access_token, access_token_secret
      );
      const paramStr = new URLSearchParams(params).toString();
      const fullUrl = paramStr ? `${url}?${paramStr}` : url;
      const res = await fetch(fullUrl, { headers: { Authorization: auth } });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`X API error [${res.status}]: ${errBody}`);
      }
      return res.json();
    }

    // Action: get_profile - get authenticated user's profile stats
    if (action === "get_profile") {
      const data = await apiGetOAuth(`${API_BASE}/users/me`, {
        "user.fields": "public_metrics,description,profile_image_url,created_at,verified",
      });
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: get_recent_tweets - get user's recent tweets with metrics
    if (action === "get_recent_tweets") {
      const meData = await apiGetOAuth(`${API_BASE}/users/me`, {});
      const userId = meData.data.id;

      const params: Record<string, string> = {
        max_results: body.max_results?.toString() || "20",
        "tweet.fields": "public_metrics,created_at,text,entities,referenced_tweets",
        exclude: "retweets",
      };
      if (body.pagination_token) params.pagination_token = body.pagination_token;

      const tweetsData = await apiGetOAuth(`${API_BASE}/users/${userId}/tweets`, params);
      return new Response(JSON.stringify(tweetsData), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: get_mentions - get recent mentions of the user
    if (action === "get_mentions") {
      const meData = await apiGetOAuth(`${API_BASE}/users/me`, {});
      const userId = meData.data.id;

      const params: Record<string, string> = {
        max_results: body.max_results?.toString() || "20",
        "tweet.fields": "public_metrics,created_at,text,author_id,conversation_id,in_reply_to_user_id",
        expansions: "author_id",
        "user.fields": "name,username,profile_image_url,public_metrics",
      };
      if (body.pagination_token) params.pagination_token = body.pagination_token;

      const mentionsData = await apiGetOAuth(`${API_BASE}/users/${userId}/mentions`, params);
      return new Response(JSON.stringify(mentionsData), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: get_followers_count - get follower count over time (current snapshot)
    if (action === "get_followers_count") {
      const data = await apiGetOAuth(`${API_BASE}/users/me`, {
        "user.fields": "public_metrics",
      });
      return new Response(JSON.stringify({
        followers_count: data.data.public_metrics.followers_count,
        following_count: data.data.public_metrics.following_count,
        tweet_count: data.data.public_metrics.tweet_count,
        listed_count: data.data.public_metrics.listed_count,
        like_count: data.data.public_metrics.like_count,
        timestamp: new Date().toISOString(),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: reply_to_tweet - post a reply to a specific tweet
    if (action === "reply_to_tweet") {
      const { tweet_id, text } = body;
      if (!tweet_id || !text) throw new Error("tweet_id and text required");

      const url = `${API_BASE}/tweets`;
      const authHeader = await generateOAuthHeader(
        "POST", url, {},
        consumerKey, consumerSecret, access_token, access_token_secret
      );
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: authHeader, "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          reply: { in_reply_to_tweet_id: tweet_id },
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Failed to reply [${res.status}]: ${errBody}`);
      }
      const data = await res.json();
      return new Response(JSON.stringify({
        success: true,
        tweet_id: data.data.id,
        tweet_url: `https://x.com/i/status/${data.data.id}`,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: unknown) {
    console.error("x-analytics error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
