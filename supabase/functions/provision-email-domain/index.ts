import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Provision an email domain for a Glass AI user.
 * 
 * Flow:
 * 1. Generate a lookalike domain from user's current domain
 * 2. Call VTB's domain-setup to purchase + configure DNS
 * 3. Call VTB's inframail-sync to provision mailboxes
 * 4. Call VTB's warmup-factory to create identities
 * 5. Register everything in Glass AI's local tables
 * 
 * This is the "one-click email" magic — user gets outbound email
 * capabilities without any configuration.
 */

// Generate lookalike domain variants
function generateLookalikes(domain: string): string[] {
  const parts = domain.split(".");
  const name = parts[0];
  const tld = parts.slice(1).join(".");
  
  const variants: string[] = [];
  
  // Add dash variants
  if (name.length > 4) {
    const mid = Math.floor(name.length / 2);
    variants.push(`${name.slice(0, mid)}-${name.slice(mid)}.${tld}`);
  }
  
  // Add prefix/suffix variants
  variants.push(`get${name}.${tld}`);
  variants.push(`try${name}.${tld}`);
  variants.push(`${name}hq.${tld}`);
  variants.push(`${name}-mail.${tld}`);
  variants.push(`hello${name}.${tld}`);
  
  // Alternative TLDs
  variants.push(`${name}.co`);
  variants.push(`${name}.io`);
  variants.push(`${name}.help`);
  variants.push(`${name}.email`);
  
  return variants;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, source_domain, preferred_domain, mailbox_count = 3, action = "provision", provider = "mailcow" } = await req.json();
    if (!user_id) throw new Error("user_id required");

    // ─── Tier check ───
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("plan")
      .eq("user_id", user_id)
      .maybeSingle();

    const plan = sub?.plan || "starter";
    if (plan === "starter" || plan === "free") {
      return new Response(JSON.stringify({
        success: false,
        error: "Email provisioning requires Pro tier or higher",
      }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check domain limits
    const maxDomains = plan === "power" ? 3 : 1;
    const { count: existingDomains } = await supabase
      .from("email_domains")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user_id);

    if ((existingDomains || 0) >= maxDomains) {
      return new Response(JSON.stringify({
        success: false,
        error: `Domain limit reached (${maxDomains} on ${plan} plan)`,
      }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "suggest") {
      // Just return lookalike suggestions
      if (!source_domain) throw new Error("source_domain required for suggestions");
      const suggestions = generateLookalikes(source_domain);
      return new Response(JSON.stringify({ success: true, suggestions }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Provision flow ───
    const domainToProvision = preferred_domain || (source_domain ? generateLookalikes(source_domain)[0] : null);
    if (!domainToProvision) throw new Error("Either source_domain or preferred_domain required");

    // 1. Register in Glass AI's table
    const { data: domainRecord, error: insertErr } = await supabase
      .from("email_domains")
      .insert({
        user_id,
        domain: domainToProvision,
        source_domain: source_domain || null,
        status: "provisioning",
      })
      .select()
      .single();

    if (insertErr) throw new Error(`Failed to create domain record: ${insertErr.message}`);

    // ─── Provider routing: mailcow (default) → inframail fallback ───
    const mailcowUrl = Deno.env.get("MAILCOW_API_URL");
    const mailcowKey = Deno.env.get("MAILCOW_API_KEY");
    const vtbUrl = Deno.env.get("VTB_SUPABASE_URL");
    const vtbKey = Deno.env.get("VTB_API_KEY");

    const useMailcow = provider === "mailcow" && mailcowUrl && mailcowKey;
    const useInframail = !useMailcow && vtbUrl && vtbKey;

    if (useMailcow) {
      // ─── Mailcow self-hosted provisioning ───
      try {
        // Add domain to Mailcow
        const domResult = await fetch(`${mailcowUrl}/api/v1/add/domain`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-API-Key": mailcowKey! },
          body: JSON.stringify({
            domain: domainToProvision, active: "1", restart_sogo: "10",
            max_new_mailbox_quota: 1073741824, def_new_mailbox_quota: 536870912,
            max_num_aliases_for_domain: 100, max_num_mboxes_for_domain: 50,
            max_quota_for_domain: 10737418240,
          }),
        });

        if (domResult.ok) {
          // Generate DKIM
          await fetch(`${mailcowUrl}/api/v1/add/dkim`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-API-Key": mailcowKey! },
            body: JSON.stringify({ domains: domainToProvision, dkim_selector: "dkim", key_size: 2048 }),
          });

          await supabase.from("email_domains").update({
            status: "warming",
            dkim_verified: true,
            registrar: "mailcow-self-hosted",
          }).eq("id", domainRecord.id);

          // Provision mailboxes
          const firstNames = ["Alex", "Jordan", "Taylor", "Morgan", "Casey"];
          const lastNames = ["Rivers", "Stone", "Blake", "Quinn", "Reed"];
          const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%";

          for (let i = 0; i < mailbox_count; i++) {
            const firstName = firstNames[i % firstNames.length];
            const lastName = lastNames[i % lastNames.length];
            const localPart = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
            const emailAddr = `${localPart}@${domainToProvision}`;

            // Generate password
            const arr = new Uint8Array(24);
            crypto.getRandomValues(arr);
            const password = Array.from(arr, (b) => chars[b % chars.length]).join("");

            const mbResp = await fetch(`${mailcowUrl}/api/v1/add/mailbox`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-API-Key": mailcowKey! },
              body: JSON.stringify({
                local_part: localPart, domain: domainToProvision,
                name: `${firstName} ${lastName}`, password, password2: password,
                quota: 536870912, active: "1", force_pw_update: "0",
                tls_enforce_in: "1", tls_enforce_out: "1",
              }),
            });

            if (mbResp.ok) {
              await supabase.from("email_identities").insert({
                user_id,
                domain_id: domainRecord.id,
                email_address: emailAddr,
                first_name: firstName,
                last_name: lastName,
                warming_status: "pending",
                daily_send_limit: 15,
              });
            }
          }
        } else {
          await supabase.from("email_domains").update({
            status: "provisioning",
            notes: "Mailcow domain setup failed. Check server status.",
          }).eq("id", domainRecord.id);
        }
      } catch (mcErr) {
        console.error("Mailcow provisioning failed:", mcErr);
        await supabase.from("email_domains").update({
          notes: `Mailcow failed: ${mcErr instanceof Error ? mcErr.message : "unknown"}. Falling back to manual.`,
        }).eq("id", domainRecord.id);
      }
    } else if (useInframail) {
      // ─── Legacy InfraMail provisioning via VTB ───
      try {
        const setupResp = await fetch(`${vtbUrl}/functions/v1/provision-email-domain`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${vtbKey}` },
          body: JSON.stringify({ domain: domainToProvision, dns_records: { spf: true, dkim: true, dmarc: true } }),
        });

        const setupResult = await setupResp.json();

        if (setupResult.domain_id || setupResult.status === "active") {
          await supabase.from("email_domains").update({
            dns_verified: true, dkim_verified: true, dmarc_verified: true,
            status: "warming", inframail_hosted: true,
          }).eq("id", domainRecord.id);

          const firstNames = ["Alex", "Jordan", "Taylor", "Morgan", "Casey"];
          const lastNames = ["Rivers", "Stone", "Blake", "Quinn", "Reed"];
          const provisionedIdentities: Array<{ email_address: string; first_name: string; last_name: string }> = [];

          for (let i = 0; i < mailbox_count; i++) {
            const firstName = firstNames[i % firstNames.length];
            const lastName = lastNames[i % lastNames.length];
            const emailAddr = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domainToProvision}`;

            const mbResp = await fetch(`${vtbUrl}/functions/v1/provision-mailbox`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${vtbKey}` },
              body: JSON.stringify({
                domain_id: setupResult.domain_id || domainRecord.id,
                first_name: firstName, last_name: lastName, email_address: emailAddr,
              }),
            });

            if (mbResp.ok) {
              provisionedIdentities.push({ email_address: emailAddr, first_name: firstName, last_name: lastName });
              await supabase.from("email_domains").update({ inframail_hosted: true }).eq("id", domainRecord.id);
            }
          }

          for (const identity of provisionedIdentities) {
            await fetch(`${vtbUrl}/functions/v1/start-warmup`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${vtbKey}` },
              body: JSON.stringify({ email_address: identity.email_address, daily_limit: 15 }),
            });

            await supabase.from("email_identities").insert({
              user_id, domain_id: domainRecord.id,
              email_address: identity.email_address,
              first_name: identity.first_name, last_name: identity.last_name,
              warming_status: "warming", daily_send_limit: 15,
            });
          }
        } else {
          await supabase.from("email_domains").update({
            status: "provisioning",
            notes: `VTB setup pending: ${setupResult.error || "in progress"}`,
          }).eq("id", domainRecord.id);
        }
      } catch (vtbErr) {
        console.error("VTB cross-project call failed:", vtbErr);
        await supabase.from("email_domains").update({
          notes: `VTB provisioning failed: ${vtbErr instanceof Error ? vtbErr.message : "unknown"}. Manual setup required.`,
        }).eq("id", domainRecord.id);
      }
    } else {
      await supabase.from("email_domains").update({
        notes: "No email provider configured. Set MAILCOW_API_URL+MAILCOW_API_KEY or VTB credentials.",
      }).eq("id", domainRecord.id);
    }

    // 5. Log audit event
    await supabase.rpc("log_audit", {
      _user_id: user_id,
      _action: "email_domain_provisioned",
      _resource_type: "email_domain",
      _resource_id: domainRecord.id,
      _metadata: { domain: domainToProvision, source_domain, plan },
    });

    return new Response(JSON.stringify({
      success: true,
      domain: domainRecord,
      message: `Domain ${domainToProvision} is being provisioned. Warmup takes 7-14 days before sending is available.`,
      estimated_ready: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in provision-email-domain:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
