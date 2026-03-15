import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // User client for auth validation
  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const token = authHeader.replace("Bearer ", "");
  const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
  if (claimsError || !claimsData?.claims) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const userId = claimsData.claims.sub as string;

  // Service role client for credential operations (tokens should not be in RLS-filtered queries for agent use)
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { action, ...payload } = await req.json();

  try {
    switch (action) {
      case "list": {
        // List credentials (metadata only, never return tokens to client)
        const { data, error } = await adminClient
          .from("agent_credentials")
          .select("id, service_name, service_label, scopes, metadata, is_active, last_used_at, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (error) throw error;
        return json({ credentials: data });
      }

      case "store": {
        const { service_name, service_label, access_token, refresh_token, token_expires_at, scopes, metadata } = payload;
        if (!service_name || !access_token) {
          return json({ error: "service_name and access_token required" }, 400);
        }

        // Check tier limits
        const tierLimit = await getTierLimit(adminClient, userId);
        const { count } = await adminClient
          .from("agent_credentials")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("is_active", true);

        if ((count ?? 0) >= tierLimit.max_connected_services) {
          return json({ error: `Your plan allows ${tierLimit.max_connected_services} connected services. Upgrade for more.` }, 403);
        }

        const { data, error } = await adminClient
          .from("agent_credentials")
          .upsert({
            user_id: userId,
            service_name,
            service_label: service_label || service_name,
            access_token,
            refresh_token: refresh_token || null,
            token_expires_at: token_expires_at || null,
            scopes: scopes || [],
            metadata: metadata || {},
            is_active: true,
          }, { onConflict: "user_id,service_name,service_label" })
          .select("id, service_name, service_label, is_active, created_at")
          .single();

        if (error) throw error;
        return json({ credential: data });
      }

      case "revoke": {
        const { credential_id } = payload;
        const { error } = await adminClient
          .from("agent_credentials")
          .update({ is_active: false })
          .eq("id", credential_id)
          .eq("user_id", userId);

        if (error) throw error;
        return json({ success: true });
      }

      case "delete": {
        const { credential_id } = payload;
        const { error } = await adminClient
          .from("agent_credentials")
          .delete()
          .eq("id", credential_id)
          .eq("user_id", userId);

        if (error) throw error;
        return json({ success: true });
      }

      case "get_limits": {
        const limits = await getTierLimit(adminClient, userId);
        const { count } = await adminClient
          .from("agent_credentials")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("is_active", true);

        // Get today's usage count
        const today = new Date().toISOString().split("T")[0];
        const { count: usageCount } = await adminClient
          .from("agent_credential_usage")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .gte("created_at", `${today}T00:00:00Z`);

        return json({
          limits,
          current: {
            connected_services: count ?? 0,
            daily_actions_used: usageCount ?? 0,
          },
        });
      }

      // Internal: called by agent-run to get a token (server-to-server only)
      case "use_credential": {
        const { credential_id, run_id, action_type, action_detail } = payload;

        // Check daily limit
        const limits = await getTierLimit(adminClient, userId);
        const today = new Date().toISOString().split("T")[0];
        const { count: usageCount } = await adminClient
          .from("agent_credential_usage")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .gte("created_at", `${today}T00:00:00Z`);

        if ((usageCount ?? 0) >= limits.max_daily_actions) {
          return json({ error: "Daily action limit reached. Upgrade for more." }, 429);
        }

        // Fetch credential
        const { data: cred, error: credError } = await adminClient
          .from("agent_credentials")
          .select("*")
          .eq("id", credential_id)
          .eq("user_id", userId)
          .eq("is_active", true)
          .single();

        if (credError || !cred) {
          return json({ error: "Credential not found or inactive" }, 404);
        }

        // Log usage
        await adminClient.from("agent_credential_usage").insert({
          credential_id,
          user_id: userId,
          run_id: run_id || null,
          action_type,
          action_detail: action_detail || null,
        });

        // Update last_used_at
        await adminClient
          .from("agent_credentials")
          .update({ last_used_at: new Date().toISOString() })
          .eq("id", credential_id);

        // Return the token (only for server-side agent use)
        return json({
          access_token: cred.access_token,
          refresh_token: cred.refresh_token,
          metadata: cred.metadata,
          service_name: cred.service_name,
        });
      }

      default:
        return json({ error: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    console.error("credential-vault error:", err);
    return json({ error: err.message }, 500);
  }
});

async function getTierLimit(adminClient: any, userId: string) {
  // Check subscription to determine tier
  const { data: sub } = await adminClient
    .from("subscriptions")
    .select("plan")
    .eq("user_id", userId)
    .eq("status", "active")
    .single();

  const tier = sub?.plan || "free";

  const { data: limits } = await adminClient
    .from("agent_tier_limits")
    .select("*")
    .eq("tier", tier)
    .single();

  return limits || { max_connected_services: 2, max_daily_actions: 10, max_autonomy_level: "draft" };
}

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
      "Content-Type": "application/json",
    },
  });
}
