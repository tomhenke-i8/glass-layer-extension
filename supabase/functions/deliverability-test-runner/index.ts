import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const FIRECRAWL_V2 = "https://api.firecrawl.dev/v2";

/**
 * Fetch a fresh mail-tester address by scraping their homepage.
 * Mail-tester displays a unique test address on every page load.
 */
async function fetchMailTesterAddress(firecrawlKey: string): Promise<{ address: string; resultUrl: string }> {
  const res = await fetch(`${FIRECRAWL_V2}/scrape`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${firecrawlKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: "https://www.mail-tester.com/",
      formats: ["html"],
      onlyMainContent: false,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Firecrawl scrape failed: ${data.error || res.status}`);

  const html: string = data.data?.html || data.html || "";
  // Match patterns like: test-abc123xyz@srv1.mail-tester.com
  const match = html.match(/test-[a-z0-9]+@srv1\.mail-tester\.com/i);
  if (!match) throw new Error("Could not extract mail-tester address from page");

  const address = match[0];
  const token = address.split("@")[0].replace("test-", "");
  const resultUrl = `https://www.mail-tester.com/${token}`;
  return { address, resultUrl };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    const vtbUrl = Deno.env.get("VTB_SUPABASE_URL");
    const vtbKey = Deno.env.get("VTB_API_KEY");

    if (!firecrawlKey) throw new Error("FIRECRAWL_API_KEY not configured");
    if (!vtbUrl || !vtbKey) throw new Error("VTB bridge not configured");

    const admin = createClient(supabaseUrl, serviceKey);
    const vtbDb = createClient(vtbUrl, vtbKey);

    const body = await req.json().catch(() => ({}));
    const { user_id, identity_ids, scheduled = false } = body;

    let userId = user_id;
    let identities: any[] = [];

    if (scheduled) {
      // Pull due schedules from Glass AI, then resolve identity rows from VTB.
      const { data: dueSchedules } = await admin
        .from("deliverability_test_schedules")
        .select("identity_id, user_id")
        .eq("is_active", true)
        .lte("next_run_at", new Date().toISOString())
        .limit(20);

      const dueIds = (dueSchedules || []).map((s: any) => s.identity_id);
      if (dueIds.length) {
        const { data: vtbIdents, error: vtbErr } = await vtbDb
          .from("email_identities")
          .select("id, email_address, warming_status, warming_score, user_id")
          .in("id", dueIds);
        if (vtbErr) throw new Error(`VTB identity fetch failed: ${vtbErr.message}`);
        identities = vtbIdents || [];
      }
    } else {
      // On-demand: authenticate the user, then fetch THEIR identities from VTB.
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) throw new Error("Authorization required");
      const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user } } = await userClient.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      userId = user.id;

      let query = vtbDb
        .from("email_identities")
        .select("id, email_address, warming_status, warming_score, user_id")
        .eq("user_id", userId)
        .in("warming_status", ["warming", "warmed", "graduated", "active"]);

      if (identity_ids?.length) query = query.in("id", identity_ids);

      const { data, error } = await query;
      if (error) throw new Error(`VTB identity fetch failed: ${error.message}`);
      identities = data || [];
    }

    if (!identities.length) {
      return new Response(
        JSON.stringify({ success: true, tests: [], message: "No identities to test" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: any[] = [];

    for (const identity of identities) {
      try {
        // 1. Fetch fresh mail-tester address
        const { address, resultUrl } = await fetchMailTesterAddress(firecrawlKey);

        // 2. Insert pending test row
        const { data: testRow, error: insertErr } = await admin
          .from("deliverability_tests")
          .insert({
            user_id: identity.user_id || userId,
            identity_id: identity.id,
            identity_email: identity.email_address,
            warming_status: identity.warming_status,
            warming_score: identity.warming_score,
            test_address: address,
            result_url: resultUrl,
            scheduled_run: scheduled,
          })
          .select()
          .single();

        if (insertErr) throw insertErr;

        // 3. Send via VTB send-email
        const vtbRes = await fetch(`${vtbUrl}/functions/v1/send-email`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${vtbKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            to: address,
            subject: `Deliverability Test — ${identity.email_address} — ${new Date().toISOString().split("T")[0]}`,
            body: `<html><body style="font-family:Arial,sans-serif;padding:20px;max-width:600px;">
              <h2>Deliverability Test</h2>
              <p>This is an automated deliverability test from <strong>${identity.email_address}</strong>.</p>
              <p>Sent via Glass AI Deliverability Harness on ${new Date().toUTCString()}.</p>
              <p>Identity warming status: <strong>${identity.warming_status || "unknown"}</strong></p>
              <p>Warming score: <strong>${identity.warming_score ?? "n/a"}</strong></p>
              <p>If you're reading this, please disregard — this is not a real outreach.</p>
              <hr/>
              <p style="font-size:12px;color:#888;">Test ID: ${testRow.id}</p>
            </body></html>`,
            from_email: identity.email_address,
            from_name: "Glass AI Deliverability Test",
            user_id: identity.user_id || userId,
            skip_unsubscribe_check: true,
          }),
        });

        const vtbResult = await vtbRes.json();
        const sendOk = vtbRes.ok && vtbResult.success !== false;

        await admin
          .from("deliverability_tests")
          .update({
            send_status: sendOk ? "sent" : "failed",
            send_error: sendOk ? null : (vtbResult.error || `VTB ${vtbRes.status}`),
            sent_at: new Date().toISOString(),
          })
          .eq("id", testRow.id);

        // 4. Update schedule if scheduled run
        if (scheduled) {
          const { data: sched } = await admin
            .from("deliverability_test_schedules")
            .select("cadence")
            .eq("identity_id", identity.id)
            .single();

          const cadenceDays: Record<string, number> = {
            daily: 1, weekly: 7, biweekly: 14, monthly: 30,
          };
          const days = cadenceDays[sched?.cadence || "weekly"] || 7;
          const nextRun = new Date(Date.now() + days * 86400000).toISOString();

          await admin
            .from("deliverability_test_schedules")
            .update({ last_run_at: new Date().toISOString(), next_run_at: nextRun })
            .eq("identity_id", identity.id);
        }

        results.push({ identity: identity.email_address, test_id: testRow.id, send_ok: sendOk, result_url: resultUrl });
      } catch (err: any) {
        console.error(`Failed for ${identity.email_address}:`, err.message);
        results.push({ identity: identity.email_address, error: err.message });
      }
    }

    return new Response(JSON.stringify({ success: true, tests: results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("deliverability-test-runner error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
