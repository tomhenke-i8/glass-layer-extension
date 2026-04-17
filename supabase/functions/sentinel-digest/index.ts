import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/**
 * Sentinel Digest
 *
 * Receives a Playwright Sentinel run report from GitHub Actions and emails
 * a human-readable digest to the founder. Forwards to VTB's send-email
 * (same path as outreach) so it doesn't depend on extra infrastructure.
 *
 * Auth: requires SENTINEL_DIGEST_TOKEN header (set as a GitHub secret).
 *
 * Request body:
 *   {
 *     timestamp: string,
 *     summary: { totalPaths, passed, failed, firstTryPasses, pathReliabilityScore },
 *     failedPaths: string[],
 *     healLog: [...],
 *     highFragilityAreas: string[],
 *     run_url?: string,         // GitHub Actions run URL
 *     base_url?: string         // which env was tested
 *   }
 */
serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const expectedToken = Deno.env.get("SENTINEL_DIGEST_TOKEN");
    const providedToken = req.headers.get("x-sentinel-token");
    if (expectedToken && providedToken !== expectedToken) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const VTB_SUPABASE_URL = Deno.env.get("VTB_SUPABASE_URL");
    const VTB_API_KEY = Deno.env.get("VTB_API_KEY");
    const RECIPIENT = Deno.env.get("SENTINEL_DIGEST_EMAIL") || "tomhenke@innov8.healthcare";

    if (!VTB_SUPABASE_URL || !VTB_API_KEY) {
      console.error("VTB delivery not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Email delivery not configured" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const report = await req.json();
    const summary = report.summary || {};
    const failedPaths: string[] = report.failedPaths || [];
    const passed = Number(summary.passed ?? 0);
    const total = Number(summary.totalPaths ?? 0);
    const score = summary.pathReliabilityScore ?? "n/a";
    const allGreen = failedPaths.length === 0 && total > 0;

    const statusEmoji = allGreen ? "✅" : "🚨";
    const statusText = allGreen ? "All systems green" : `${failedPaths.length} path(s) failed`;
    const subject = `${statusEmoji} Glass AI Sentinel — ${statusText} (${passed}/${total})`;

    const html = `
      <div style="font-family: -apple-system, system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 8px 0;">${statusEmoji} Sentinel Nightly Report</h2>
        <p style="color: #666; margin: 0 0 24px 0; font-size: 14px;">
          ${new Date(report.timestamp || Date.now()).toUTCString()}<br/>
          Tested: <code>${report.base_url || "https://glassai.lovable.app"}</code>
        </p>

        <div style="background: ${allGreen ? "#ecfdf5" : "#fef2f2"}; border-left: 4px solid ${allGreen ? "#10b981" : "#ef4444"}; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
          <strong style="font-size: 18px;">${statusText}</strong><br/>
          <span style="color: #555;">Reliability score: <strong>${score}</strong> · Passed ${passed}/${total}</span>
        </div>

        ${failedPaths.length > 0 ? `
          <h3 style="margin: 24px 0 8px 0; color: #991b1b;">❌ Failed paths</h3>
          <ul style="padding-left: 20px;">
            ${failedPaths.map((id) => `<li><code>${id}</code></li>`).join("")}
          </ul>
        ` : `<p style="color: #059669;">No failures detected. Sleep well.</p>`}

        ${(report.healLog || []).length > 0 ? `
          <h3 style="margin: 24px 0 8px 0;">🔧 Auto-healed selectors (${report.healLog.length})</h3>
          <p style="color: #666; font-size: 13px;">Sentinel found alternate selectors and updated the vault. No action needed unless this keeps happening on the same path.</p>
        ` : ""}

        ${report.run_url ? `
          <p style="margin-top: 32px;">
            <a href="${report.run_url}" style="background: #111; color: #fff; padding: 10px 16px; border-radius: 6px; text-decoration: none; font-size: 14px;">
              View full run on GitHub →
            </a>
          </p>
        ` : ""}

        <hr style="margin: 32px 0; border: 0; border-top: 1px solid #eee;"/>
        <p style="color: #999; font-size: 12px; margin: 0;">
          Glass AI Sentinel · Nightly smoke test of 7 launch-critical paths.<br/>
          To pause: disable the <code>sentinel-nightly</code> workflow in GitHub Actions.
        </p>
      </div>
    `;

    const text = [
      `${statusEmoji} Sentinel Nightly — ${statusText}`,
      `Tested: ${report.base_url || "https://glassai.lovable.app"}`,
      `Score: ${score} (${passed}/${total} passed)`,
      "",
      failedPaths.length ? `Failed: ${failedPaths.join(", ")}` : "All paths green.",
      report.run_url ? `\nFull run: ${report.run_url}` : "",
    ].join("\n");

    const vtbResponse = await fetch(`${VTB_SUPABASE_URL}/functions/v1/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VTB_API_KEY}`,
      },
      body: JSON.stringify({
        to: RECIPIENT,
        subject,
        body: html,
        text_body: text,
        from_name: "Glass AI Sentinel",
        from_email: "sentinel@notify.glassai.dev",
        skip_unsubscribe_check: true,
        delivery_channel: "auto",
      }),
    });

    const vtbResult = await vtbResponse.json().catch(() => ({}));

    if (!vtbResponse.ok) {
      console.error(`VTB digest send failed [${vtbResponse.status}]:`, vtbResult);
      return new Response(
        JSON.stringify({
          success: false,
          error: vtbResult.error || `Email delivery failed (${vtbResponse.status})`,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Sentinel digest sent to ${RECIPIENT}: ${subject}`);
    return new Response(
      JSON.stringify({ success: true, recipient: RECIPIENT, allGreen, failed: failedPaths.length }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("sentinel-digest error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
