import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Mailcow Admin — Headless management of domains, mailboxes, DKIM,
 * and multi-tenant client provisioning via Mailcow REST API.
 *
 * Actions:
 *   add_domain      — Add domain + generate DKIM
 *   add_mailbox     — Create mailbox with SMTP/IMAP creds
 *   get_dkim        — Retrieve DKIM public key for DNS
 *   list_mailboxes  — List mailboxes for a domain
 *   delete_mailbox  — Remove a mailbox
 *   provision_client — Full client setup (domain + DKIM + N mailboxes)
 *   health          — Check Mailcow API connectivity
 */

async function mailcowApi(path: string, method: string, body?: unknown) {
  const baseUrl = Deno.env.get("MAILCOW_API_URL");
  const apiKey = Deno.env.get("MAILCOW_API_KEY");

  if (!baseUrl || !apiKey) {
    throw new Error("MAILCOW_API_URL and MAILCOW_API_KEY secrets must be configured");
  }

  const url = `${baseUrl}/api/v1${path}`;
  const opts: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiKey,
    },
  };
  if (body) opts.body = JSON.stringify(body);

  const resp = await fetch(url, opts);
  const text = await resp.text();

  try {
    return { ok: resp.ok, status: resp.status, data: JSON.parse(text) };
  } catch {
    return { ok: resp.ok, status: resp.status, data: text };
  }
}

function generatePassword(length = 24): string {
  const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%";
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json();
    const { action } = body;

    // ─── Health check ───
    if (action === "health") {
      const result = await mailcowApi("/get/status/containers", "GET");
      return new Response(JSON.stringify({ ok: result.ok, data: result.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Add domain ───
    if (action === "add_domain") {
      const { domain } = body;
      if (!domain) throw new Error("domain required");

      const result = await mailcowApi("/add/domain", "POST", {
        domain,
        active: "1",
        restart_sogo: "10",
        max_new_mailbox_quota: 1073741824, // 1GB
        def_new_mailbox_quota: 536870912,  // 512MB
        max_num_aliases_for_domain: 100,
        max_num_mboxes_for_domain: 50,
        max_quota_for_domain: 10737418240, // 10GB
      });

      // Auto-generate DKIM
      if (result.ok) {
        await mailcowApi("/add/dkim", "POST", {
          domains: domain,
          dkim_selector: "dkim",
          key_size: 2048,
        });
      }

      return new Response(JSON.stringify({ ok: result.ok, domain, data: result.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Get DKIM ───
    if (action === "get_dkim") {
      const { domain } = body;
      if (!domain) throw new Error("domain required");

      const result = await mailcowApi(`/get/dkim/${domain}`, "GET");
      return new Response(JSON.stringify({ ok: result.ok, data: result.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Add mailbox ───
    if (action === "add_mailbox") {
      const { email_address, first_name, last_name, domain, quota_mb = 512 } = body;
      if (!email_address || !domain) throw new Error("email_address and domain required");

      const localPart = email_address.split("@")[0];
      const password = generatePassword();

      const result = await mailcowApi("/add/mailbox", "POST", {
        local_part: localPart,
        domain,
        name: `${first_name || localPart} ${last_name || ""}`.trim(),
        password,
        password2: password,
        quota: quota_mb * 1024 * 1024,
        active: "1",
        force_pw_update: "0",
        tls_enforce_in: "1",
        tls_enforce_out: "1",
      });

      if (result.ok) {
        return new Response(JSON.stringify({
          ok: true,
          email_address,
          smtp: { host: "mail.myglassagent.ai", port: 587, username: email_address, password },
          imap: { host: "mail.myglassagent.ai", port: 993, username: email_address, password },
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: false, data: result.data }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── List mailboxes ───
    if (action === "list_mailboxes") {
      const { domain } = body;
      const path = domain ? `/get/mailbox/${domain}` : "/get/mailbox/all";
      const result = await mailcowApi(path, "GET");
      return new Response(JSON.stringify({ ok: result.ok, data: result.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Delete mailbox ───
    if (action === "delete_mailbox") {
      const { email_address } = body;
      if (!email_address) throw new Error("email_address required");

      const result = await mailcowApi("/delete/mailbox", "POST", [email_address]);
      return new Response(JSON.stringify({ ok: result.ok, data: result.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Provision client (full setup) ───
    if (action === "provision_client") {
      const { client_name, client_slug, domain, mailbox_count = 3, mailbox_names } = body;
      if (!client_name || !client_slug || !domain) {
        throw new Error("client_name, client_slug, and domain required");
      }

      const serviceSupabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      // 1. Add domain to Mailcow
      const domainResult = await mailcowApi("/add/domain", "POST", {
        domain,
        active: "1",
        restart_sogo: "10",
        max_new_mailbox_quota: 1073741824,
        def_new_mailbox_quota: 536870912,
        max_num_aliases_for_domain: 100,
        max_num_mboxes_for_domain: 50,
        max_quota_for_domain: 10737418240,
      });

      // 2. Generate DKIM
      let dkimConfigured = false;
      if (domainResult.ok) {
        const dkimResult = await mailcowApi("/add/dkim", "POST", {
          domains: domain,
          dkim_selector: "dkim",
          key_size: 2048,
        });
        dkimConfigured = dkimResult.ok;
      }

      // 3. Create mailboxes
      const defaultNames = [
        { first: "Alex", last: "Rivers" },
        { first: "Jordan", last: "Stone" },
        { first: "Taylor", last: "Blake" },
        { first: "Morgan", last: "Quinn" },
        { first: "Casey", last: "Reed" },
      ];
      const names = mailbox_names || defaultNames.slice(0, mailbox_count);
      const createdMailboxes: Array<{
        email: string;
        smtp: { host: string; port: number; username: string; password: string };
        imap: { host: string; port: number; username: string; password: string };
      }> = [];

      for (const n of names) {
        const email = `${n.first.toLowerCase()}.${n.last.toLowerCase()}@${domain}`;
        const password = generatePassword();
        const mbResult = await mailcowApi("/add/mailbox", "POST", {
          local_part: `${n.first.toLowerCase()}.${n.last.toLowerCase()}`,
          domain,
          name: `${n.first} ${n.last}`,
          password,
          password2: password,
          quota: 536870912,
          active: "1",
          force_pw_update: "0",
          tls_enforce_in: "1",
          tls_enforce_out: "1",
        });

        if (mbResult.ok) {
          createdMailboxes.push({
            email,
            smtp: { host: "mail.myglassagent.ai", port: 587, username: email, password },
            imap: { host: "mail.myglassagent.ai", port: 993, username: email, password },
          });
        }
      }

      // 4. Register domain in email_domains
      const { data: domainRecord } = await serviceSupabase
        .from("email_domains")
        .insert({
          user_id: userId,
          domain,
          status: "warming",
          dns_verified: false,
          dkim_verified: dkimConfigured,
          registrar: "mailcow-self-hosted",
          notes: `Client: ${client_name}. Mailcow provisioned.`,
        })
        .select()
        .single();

      // 5. Register identities
      for (const mb of createdMailboxes) {
        const parts = mb.email.split("@")[0].split(".");
        await serviceSupabase.from("email_identities").insert({
          user_id: userId,
          domain_id: domainRecord?.id,
          email_address: mb.email,
          first_name: parts[0] ? parts[0][0].toUpperCase() + parts[0].slice(1) : "",
          last_name: parts[1] ? parts[1][0].toUpperCase() + parts[1].slice(1) : "",
          warming_status: "pending",
          daily_send_limit: 15,
        });
      }

      // 6. Save client config
      await serviceSupabase.from("client_email_configs").insert({
        client_name,
        client_slug,
        owner_user_id: userId,
        provider: "mailcow",
        domain,
        domain_id: domainRecord?.id,
        mailbox_count: createdMailboxes.length,
        dkim_configured: dkimConfigured,
        status: domainResult.ok ? "active" : "pending",
        smtp_host: "mail.myglassagent.ai",
        smtp_port: 587,
        imap_host: "mail.myglassagent.ai",
        imap_port: 993,
      });

      // 7. Audit
      await serviceSupabase.rpc("log_audit", {
        _user_id: userId,
        _action: "client_provisioned",
        _resource_type: "client_email_config",
        _resource_id: client_slug,
        _metadata: { client_name, domain, mailbox_count: createdMailboxes.length, provider: "mailcow" },
      });

      return new Response(JSON.stringify({
        ok: true,
        client: { client_name, client_slug, domain },
        domain_added: domainResult.ok,
        dkim_configured: dkimConfigured,
        mailboxes_created: createdMailboxes.length,
        mailboxes: createdMailboxes,
        dns_records_needed: dkimConfigured
          ? "Retrieve DKIM via get_dkim action + add MX/SPF/DMARC records"
          : "Domain setup may have failed — check Mailcow admin",
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ error: "Unknown action. Use: health, add_domain, get_dkim, add_mailbox, list_mailboxes, delete_mailbox, provision_client" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("mailcow-admin error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
