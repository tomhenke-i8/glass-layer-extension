import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function generateCode(): string {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return String(array[0] % 1000000).padStart(6, "0");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Get user from auth header
    const authHeader = req.headers.get("authorization")?.replace("Bearer ", "");
    if (!authHeader) throw new Error("Not authenticated");

    const { data: { user }, error: userErr } = await supabase.auth.getUser(authHeader);
    if (userErr || !user) throw new Error("Invalid session");

    const body = await req.json().catch(() => ({}));
    const action = body.action || "send";

    if (action === "verify") {
      // Verify a code
      const code = body.code;
      if (!code) throw new Error("Code required");

      const { data: codeRow } = await supabase
        .from("verification_codes")
        .select("*")
        .eq("user_id", user.id)
        .eq("code", code)
        .eq("used", false)
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!codeRow) {
        return new Response(
          JSON.stringify({ verified: false, error: "Invalid or expired code" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }

      // Mark code as used and update profile
      await supabase
        .from("verification_codes")
        .update({ used: true })
        .eq("id", codeRow.id);

      await supabase
        .from("profiles")
        .update({ identity_verified: true, verified_at: new Date().toISOString() })
        .eq("user_id", user.id);

      return new Response(
        JSON.stringify({ verified: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send a new code
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 min

    // Clean up old codes
    await supabase
      .from("verification_codes")
      .delete()
      .eq("user_id", user.id)
      .eq("used", false);

    // Store new code
    await supabase
      .from("verification_codes")
      .insert({
        user_id: user.id,
        code,
        email: user.email!,
        expires_at: expiresAt,
      });

    // Send email via the existing send-email function
    const emailRes = await supabase.functions.invoke("send-email", {
      body: {
        to: user.email,
        subject: "Your Glass AI verification code",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
            <h2 style="color: #1a1a1a; margin-bottom: 8px;">Verify your identity</h2>
            <p style="color: #666; font-size: 14px; margin-bottom: 24px;">
              Enter this code in Glass AI to unlock full platform features. It expires in 10 minutes.
            </p>
            <div style="background: #f5f5f5; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="font-family: monospace; font-size: 32px; letter-spacing: 8px; font-weight: bold; color: #1a1a1a;">
                ${code}
              </span>
            </div>
            <p style="color: #999; font-size: 12px;">
              If you didn't request this, you can safely ignore this email.
            </p>
          </div>
        `,
      },
    });

    if (emailRes.error) {
      console.error("Email send failed:", emailRes.error);
      // Still return success — code is stored, they can try resend
    }

    return new Response(
      JSON.stringify({ sent: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});
