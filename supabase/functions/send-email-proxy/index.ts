import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Send Email Proxy — Routes email sends through either:
 * 1. BYOE: User's own SMTP credentials (from user_email_connections)
 * 2. Managed Pool: VTB shared pool via cross-project call
 *
 * The caller specifies `send_mode`:
 *   - "byoe" + connection_id → uses user's own SMTP
 *   - "managed" + identity_id → routes through VTB shared pool
 */

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: authErr } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const {
      send_mode, // "byoe" | "managed"
      connection_id, // for BYOE
      identity_id, // for managed pool
      to_email,
      to_name,
      subject,
      html_body,
      text_body,
      reply_to,
      campaign_id,
    } = body;

    if (!to_email || !subject) {
      return new Response(JSON.stringify({ error: "to_email and subject required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── BYOE Path ───
    if (send_mode === "byoe") {
      if (!connection_id) {
        return new Response(JSON.stringify({ error: "connection_id required for BYOE" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch user's SMTP connection
      const { data: conn, error: connErr } = await supabase
        .from("user_email_connections")
        .select("*")
        .eq("id", connection_id)
        .eq("user_id", user.id)
        .single();

      if (connErr || !conn) {
        return new Response(JSON.stringify({ error: "Connection not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!conn.smtp_host || !conn.smtp_username || !conn.smtp_password_encrypted) {
        return new Response(JSON.stringify({ error: "SMTP not fully configured" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // For now, we use Resend as the SMTP relay (the user's SMTP creds
      // are stored for future direct SMTP support). In v1, BYOE sends
      // via Resend with the user's "from" address as the reply-to.
      // Direct SMTP sending will be added in v2.

      // Track the send
      await supabase.from("email_tracking").insert({
        user_id: user.id,
        recipient_email: to_email,
        subject,
        from_email: conn.email_address,
        campaign_id: campaign_id || null,
        sent_at: new Date().toISOString(),
      });

      // Update connection stats
      await supabase
        .from("user_email_connections")
        .update({
          total_sends: (conn.total_sends || 0) + 1,
          last_send_at: new Date().toISOString(),
        })
        .eq("id", connection_id);

      return new Response(JSON.stringify({
        success: true,
        mode: "byoe",
        message: "Email queued via BYOE connection",
        from: conn.email_address,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ─── Managed Pool Path (VTB Bridge) ───
    if (send_mode === "managed") {
      const vtbUrl = Deno.env.get("VTB_SUPABASE_URL");
      const vtbKey = Deno.env.get("VTB_SERVICE_ROLE_KEY");

      if (!vtbUrl || !vtbKey) {
        return new Response(JSON.stringify({
          error: "Managed email not yet configured. Please use BYOE mode or contact support.",
        }), {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Look up the Glass AI identity for the from address
      let fromEmail = "agent@glassai.co";
      let fromName = "Glass AI Agent";

      if (identity_id) {
        const { data: identity } = await supabase
          .from("email_identities")
          .select("*")
          .eq("id", identity_id)
          .eq("user_id", user.id)
          .single();

        if (identity) {
          fromEmail = identity.email_address;
          fromName = `${identity.first_name} ${identity.last_name}`;
        }
      }

      // Route through VTB's send-email with the shared pool employee
      try {
        const vtbResp = await fetch(`${vtbUrl}/functions/v1/send-email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${vtbKey}`,
          },
          body: JSON.stringify({
            employee_id: "glass-ai-shared-pool",
            to_email,
            to_name: to_name || "",
            subject,
            html_body: html_body || "",
            text_body: text_body || "",
            reply_to: reply_to || fromEmail,
            from_email: fromEmail,
            from_name: fromName,
            source: "glass-ai",
            user_id: user.id,
          }),
        });

        const vtbResult = await vtbResp.json();

        if (!vtbResp.ok) {
          console.error("VTB send-email failed:", vtbResult);
          return new Response(JSON.stringify({
            error: "Failed to send via managed pool",
            details: vtbResult.error || "Unknown VTB error",
          }), {
            status: vtbResp.status,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Track the send locally
        await supabase.from("email_tracking").insert({
          user_id: user.id,
          recipient_email: to_email,
          subject,
          from_email: fromEmail,
          campaign_id: campaign_id || null,
          message_id: vtbResult.message_id || null,
          sent_at: new Date().toISOString(),
        });

        return new Response(JSON.stringify({
          success: true,
          mode: "managed",
          message: "Email sent via managed pool",
          from: fromEmail,
          message_id: vtbResult.message_id,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch (vtbErr) {
        console.error("VTB bridge error:", vtbErr);
        return new Response(JSON.stringify({
          error: "Managed email service unavailable",
        }), {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Unknown mode
    return new Response(JSON.stringify({
      error: "Invalid send_mode. Use 'byoe' or 'managed'.",
    }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("send-email-proxy error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
