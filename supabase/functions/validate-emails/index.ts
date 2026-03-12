import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface ValidationResult {
  email: string;
  status: string; // valid, invalid, risky, unknown
  reason?: string;
}

async function validateSingleEmail(email: string, apiKey: string): Promise<ValidationResult> {
  try {
    const url = `https://emailverifier.reoon.com/api/v1/verify?email=${encodeURIComponent(email)}&key=${apiKey}&mode=power`;
    const res = await fetch(url);
    if (!res.ok) {
      return { email, status: "unknown", reason: `API error: ${res.status}` };
    }
    const data = await res.json();
    let status = "unknown";
    const reoonStatus = (data.status || "").toLowerCase();
    if (reoonStatus === "safe" || reoonStatus === "valid") {
      status = "valid";
    } else if (reoonStatus === "invalid" || data.is_deliverable === false) {
      status = "invalid";
    } else if (reoonStatus === "risky" || reoonStatus === "low_deliverability") {
      status = "risky";
    } else if (data.is_disposable === true || data.is_spamtrap === true) {
      status = "invalid";
    } else if (data.is_catch_all === true) {
      status = "risky";
    } else if (data.is_deliverable === true && data.is_safe_to_send === true) {
      status = "valid";
    }
    return { email, status, reason: data.is_role_account ? "role_account" : undefined };
  } catch (err) {
    return { email, status: "unknown", reason: String(err) };
  }
}

async function processWithConcurrency<T, R>(
  items: T[], concurrency: number, delayMs: number, fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    results.push(...await Promise.all(batch.map(fn)));
    if (i + concurrency < items.length) {
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
  return results;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const REOON_API_KEY = Deno.env.get("REOON_API_KEY");
    if (!REOON_API_KEY) throw new Error("REOON_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, campaign_id, emails: rawEmails, batch_size = 50 } = await req.json();
    if (!user_id) throw new Error("user_id required");

    let emailsToValidate: Array<{ id: string; email: string }> = [];

    if (rawEmails?.length) {
      // Direct email list validation
      emailsToValidate = rawEmails.map((e: string, i: number) => ({ id: `direct_${i}`, email: e }));
    } else if (campaign_id) {
      // Validate campaign contacts
      const { data, error } = await supabase
        .from("campaign_contacts")
        .select("id, email")
        .eq("campaign_id", campaign_id)
        .eq("user_id", user_id)
        .in("status", ["pending", "active"])
        .limit(batch_size);
      if (error) throw error;
      emailsToValidate = (data || []).map(r => ({ id: r.id, email: r.email }));
    }

    if (!emailsToValidate.length) {
      return new Response(JSON.stringify({ success: true, message: "No emails to validate", validated: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results = await processWithConcurrency(
      emailsToValidate, 3, 1500,
      item => validateSingleEmail(item.email, REOON_API_KEY)
    );

    let valid = 0, invalid = 0, risky = 0, unknown = 0;

    // Update campaign contacts with validation results
    for (let i = 0; i < emailsToValidate.length; i++) {
      const result = results[i];
      const record = emailsToValidate[i];
      if (result.status === "valid") valid++;
      else if (result.status === "invalid") invalid++;
      else if (result.status === "risky") risky++;
      else unknown++;

      // If validating campaign contacts, update their status
      if (campaign_id && result.status === "invalid") {
        await supabase.from("campaign_contacts").update({
          status: "bounced",
          notes: `Email invalid: ${result.reason || "undeliverable"}`,
        }).eq("id", record.id);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      summary: { total: emailsToValidate.length, valid, invalid, risky, unknown },
      results: rawEmails ? results : undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in validate-emails:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
};

serve(handler);
