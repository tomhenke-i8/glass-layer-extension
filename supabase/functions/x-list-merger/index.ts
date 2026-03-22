import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// OAuth 1.0a signature helpers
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

async function generateOAuthHeader(
  method: string,
  url: string,
  params: Record<string, string>,
  consumerKey: string,
  consumerSecret: string,
  accessToken: string,
  accessTokenSecret: string
): Promise<string> {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: consumerKey,
    oauth_nonce: crypto.randomUUID().replace(/-/g, ""),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: accessToken,
    oauth_version: "1.0",
  };

  // For POST with JSON body, do NOT include body params in signature
  const allParams = { ...oauthParams, ...params };
  const sortedKeys = Object.keys(allParams).sort();
  const paramString = sortedKeys.map(k => `${percentEncode(k)}=${percentEncode(allParams[k])}`).join("&");
  const baseString = `${method.toUpperCase()}&${percentEncode(url)}&${percentEncode(paramString)}`;
  const signingKey = `${percentEncode(consumerSecret)}&${percentEncode(accessTokenSecret)}`;
  const signature = await hmacSha1(signingKey, baseString);

  oauthParams["oauth_signature"] = signature;
  const headerParts = Object.keys(oauthParams)
    .sort()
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
    const { action, source_list_ids, destination_list_id, destination_list_name } = body;
    let access_token = body.access_token;
    let access_token_secret = body.access_token_secret;

    // If no tokens provided, try to load from stored credentials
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
            access_token_secret = cred.refresh_token; // stored in refresh_token field
          }
        }
      }
    }

    if (!access_token || !access_token_secret) {
      throw new Error("Not connected to X. Please connect your account first.");
    }

    const API_BASE = "https://api.x.com/2";

    // Helper: GET with Bearer token (app-level reads)
    async function apiGet(url: string, params?: Record<string, string>) {
      const fullUrl = params
        ? `${url}?${new URLSearchParams(params).toString()}`
        : url;
      const res = await fetch(fullUrl, {
        headers: { Authorization: `Bearer ${bearerToken}` },
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`X API GET error [${res.status}]: ${body}`);
      }
      return res.json();
    }

    // Helper: POST with OAuth 1.0a (user-level writes)
    async function apiPostOAuth(url: string, body: Record<string, unknown>) {
      const authHeader = await generateOAuthHeader(
        "POST", url, {},
        consumerKey!, consumerSecret!,
        access_token, access_token_secret
      );
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`X API POST error [${res.status}]: ${errBody}`);
      }
      return res.json();
    }

    // Action: get_owned_lists - fetch lists owned by the authenticated user
    if (action === "get_owned_lists") {
      // Get the authenticated user's ID first
      const meUrl = `${API_BASE}/users/me`;
      const meAuth = await generateOAuthHeader(
        "GET", meUrl, {},
        consumerKey, consumerSecret, access_token, access_token_secret
      );
      const meRes = await fetch(meUrl, {
        headers: { Authorization: meAuth },
      });
      if (!meRes.ok) {
        const errBody = await meRes.text();
        throw new Error(`Failed to get user info [${meRes.status}]: ${errBody}`);
      }
      const meData = await meRes.json();
      const userId = meData.data.id;

      // Get owned lists
      const listsUrl = `${API_BASE}/users/${userId}/owned_lists`;
      const listsAuth = await generateOAuthHeader(
        "GET", listsUrl, { max_results: "100" },
        consumerKey, consumerSecret, access_token, access_token_secret
      );
      const listsRes = await fetch(`${listsUrl}?max_results=100`, {
        headers: { Authorization: listsAuth },
      });
      if (!listsRes.ok) {
        const errBody = await listsRes.text();
        throw new Error(`Failed to get lists [${listsRes.status}]: ${errBody}`);
      }
      const listsData = await listsRes.json();

      return new Response(JSON.stringify({
        user_id: userId,
        user_name: meData.data.name,
        username: meData.data.username,
        lists: listsData.data || [],
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: get_list_members - get all members of a list
    if (action === "get_list_members") {
      const listId = source_list_ids?.[0];
      if (!listId) throw new Error("list ID required");

      const allMembers: any[] = [];
      let paginationToken: string | undefined;

      do {
        const params: Record<string, string> = { max_results: "100", "user.fields": "id,name,username" };
        if (paginationToken) params.pagination_token = paginationToken;

        const url = `${API_BASE}/lists/${listId}/members`;
        const data = await apiGet(url, params);
        if (data.data) allMembers.push(...data.data);
        paginationToken = data.meta?.next_token;
      } while (paginationToken);

      return new Response(JSON.stringify({ members: allMembers, count: allMembers.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: merge_lists - merge members from source lists into destination
    if (action === "merge_lists") {
      if (!source_list_ids?.length) throw new Error("source_list_ids required");

      // Step 1: Collect all unique members from source lists
      const memberMap = new Map<string, { id: string; name: string; username: string }>();

      for (const listId of source_list_ids) {
        let paginationToken: string | undefined;
        do {
          const params: Record<string, string> = { max_results: "100", "user.fields": "id,name,username" };
          if (paginationToken) params.pagination_token = paginationToken;

          const url = `${API_BASE}/lists/${listId}/members`;
          const data = await apiGet(url, params);
          if (data.data) {
            for (const member of data.data) {
              memberMap.set(member.id, member);
            }
          }
          paginationToken = data.meta?.next_token;
        } while (paginationToken);
      }

      const uniqueMembers = Array.from(memberMap.values());

      // Step 2: Create new list if no destination provided
      let targetListId = destination_list_id;
      let createdList = null;

      if (!targetListId && destination_list_name) {
        const createUrl = `${API_BASE}/lists`;
        const createData = await apiPostOAuth(createUrl, {
          name: destination_list_name,
          description: `Merged list from ${source_list_ids.length} source lists`,
          private: false,
        });
        targetListId = createData.data.id;
        createdList = createData.data;
      }

      if (!targetListId) throw new Error("destination_list_id or destination_list_name required");

      // Step 3: Add members to destination list
      let added = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const member of uniqueMembers) {
        try {
          const addUrl = `${API_BASE}/lists/${targetListId}/members`;
          await apiPostOAuth(addUrl, { user_id: member.id });
          added++;

          // Rate limit: X allows ~300 requests per 15 min window for list member add
          if (added % 25 === 0) {
            await new Promise(r => setTimeout(r, 1000));
          }
        } catch (err: any) {
          failed++;
          errors.push(`${member.username}: ${err.message}`);
          // If rate limited, wait longer
          if (err.message.includes("429")) {
            await new Promise(r => setTimeout(r, 60000));
          }
        }
      }

      return new Response(JSON.stringify({
        success: true,
        target_list_id: targetListId,
        created_list: createdList,
        total_unique_members: uniqueMembers.length,
        added,
        failed,
        errors: errors.slice(0, 10),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: lookup_list - look up a public list by ID
    if (action === "lookup_list") {
      const listId = body.list_id;
      if (!listId) throw new Error("list_id required");

      const url = `${API_BASE}/lists/${listId}`;
      const auth = await generateOAuthHeader(
        "GET", url, { "list.fields": "member_count,owner_id,description" },
        consumerKey, consumerSecret, access_token, access_token_secret
      );
      const res = await fetch(`${url}?list.fields=member_count,owner_id,description`, {
        headers: { Authorization: auth },
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Failed to lookup list [${res.status}]: ${errBody}`);
      }
      const data = await res.json();
      return new Response(JSON.stringify({ list: data.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: search_users - search for X users by query
    if (action === "search_users") {
      const query = body.query;
      if (!query) throw new Error("query required");

      // Use tweets/search to find users isn't ideal; use users/by for username lookup
      // For flexible search, we use the v1.1 users/search endpoint via OAuth
      const url = "https://api.x.com/1.1/users/search.json";
      const params: Record<string, string> = { q: query, count: "20" };
      const auth = await generateOAuthHeader(
        "GET", url, params,
        consumerKey, consumerSecret, access_token, access_token_secret
      );
      const paramStr = new URLSearchParams(params).toString();
      const res = await fetch(`${url}?${paramStr}`, {
        headers: { Authorization: auth },
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Failed to search users [${res.status}]: ${errBody}`);
      }
      const users = await res.json();
      return new Response(JSON.stringify({
        users: (users || []).map((u: any) => ({
          id: u.id_str,
          name: u.name,
          username: u.screen_name,
          followers_count: u.followers_count,
          profile_image_url: u.profile_image_url_https,
          description: u.description,
          verified: u.verified,
        })),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Action: add_users_to_list - add specific user IDs to a list
    if (action === "add_users_to_list") {
      const userIds: string[] = body.user_ids;
      const listId = body.list_id;
      const listName = body.list_name;
      if (!userIds?.length) throw new Error("user_ids required");

      let targetListId = listId;
      let createdList = null;

      if (!targetListId && listName) {
        const createUrl = `${API_BASE}/lists`;
        const createData = await apiPostOAuth(createUrl, {
          name: listName,
          description: `Curated list created via Glass AI`,
          private: false,
        });
        targetListId = createData.data.id;
        createdList = createData.data;
      }
      if (!targetListId) throw new Error("list_id or list_name required");

      let added = 0;
      let failed = 0;
      const errors: string[] = [];
      for (const userId of userIds) {
        try {
          const addUrl = `${API_BASE}/lists/${targetListId}/members`;
          await apiPostOAuth(addUrl, { user_id: userId });
          added++;
          if (added % 25 === 0) await new Promise(r => setTimeout(r, 1000));
        } catch (err: any) {
          failed++;
          errors.push(`${userId}: ${err.message}`);
          if (err.message.includes("429")) await new Promise(r => setTimeout(r, 60000));
        }
      }

      return new Response(JSON.stringify({
        success: true,
        target_list_id: targetListId,
        created_list: createdList,
        added,
        failed,
        errors: errors.slice(0, 10),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (error: unknown) {
    console.error("x-list-merger error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
