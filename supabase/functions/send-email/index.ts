import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Send Email — VTB Bridge
 *
 * Accepts the payload from Glass AI's campaign-runner and forwards it
 * to VTB's send-email endpoint. VTB handles actual delivery via
 * InfraMail SMTP (if identity exists in warming_pool) or Resend fallback.
 *
 * Called by campaign-runner with service-role key Authorization header.
 */
serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const VTB_SUPABASE_URL = Deno.env.get("VTB_SUPABASE_URL");
    const VTB_API_KEY = Deno.env.get("VTB_API_KEY");

    if (!VTB_SUPABASE_URL || !VTB_API_KEY) {
      console.error("VTB bridge not configured: missing VTB_SUPABASE_URL or VTB_API_KEY");
      return new Response(
        JSON.stringify({
          success: false,
          error: "Email delivery service not configured",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse incoming payload from campaign-runner
    const payload = await req.json();
    const {
      to,
      subject,
      body,
      from_name,
      from_email,
      reply_to,
      user_id,
      campaign_id,
      in_reply_to,
      references,
      signature,
      skip_unsubscribe_check,
    } = payload;

    if (!to || !subject || !body) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing required fields: to, subject, body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Forward to VTB's send-email endpoint
    // VTB's send-email handles:
    //   - InfraMail SMTP delivery (if from_email found in warming_pool)
    //   - Resend API fallback
    //   - Domain health guard (auto-rotates blacklisted domains)
    //   - Compliance check (unsubscribe, suppression)
    //   - Unsubscribe header injection
    const vtbPayload: Record<string, unknown> = {
      to,
      subject,
      body,
      from_name: from_name || undefined,
      from_email: from_email || undefined,
      reply_to: reply_to || undefined,
      user_id: user_id || undefined,
      campaign_id: campaign_id || undefined,
      in_reply_to: in_reply_to || undefined,
      references: references || undefined,
      signature: signature || undefined,
      skip_unsubscribe_check: skip_unsubscribe_check || false,
      // Let VTB auto-select delivery channel based on warming_pool lookup
      delivery_channel: "auto",
    };

    // Remove undefined values to keep payload clean
    for (const key of Object.keys(vtbPayload)) {
      if (vtbPayload[key] === undefined) delete vtbPayload[key];
    }

    console.log(`Proxying email to VTB: to=${to}, from=${from_email}, subject="${subject?.substring(0, 50)}"`);

    const vtbResponse = await fetch(`${VTB_SUPABASE_URL}/functions/v1/send-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${VTB_API_KEY}`,
      },
      body: JSON.stringify(vtbPayload),
    });

    const vtbResult = await vtbResponse.json();

    if (!vtbResponse.ok) {
      console.error(`VTB send-email failed [${vtbResponse.status}]:`, vtbResult);
      return new Response(
        JSON.stringify({
          success: false,
          error: vtbResult.error || `VTB delivery failed (${vtbResponse.status})`,
          vtb_status: vtbResponse.status,
        }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // VTB returns { success: true, data: { id, to, subject, channel, ... } }
    // or { success: true, simulated: true, ... } in demo mode
    // Normalize response for campaign-runner which expects sendResult.success and sendResult.data?.id
    return new Response(
      JSON.stringify({
        success: vtbResult.success ?? true,
        simulated: vtbResult.simulated || false,
        data: vtbResult.data || { id: vtbResult.id || `vtb_${Date.now()}` },
        channel: vtbResult.data?.channel || "vtb",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("send-email proxy error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
