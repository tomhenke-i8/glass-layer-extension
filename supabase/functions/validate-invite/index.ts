import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { action, invite_code, email } = await req.json();

    if (action === "validate") {
      // Validate an invite code without exposing the full table
      if (!invite_code) {
        return new Response(JSON.stringify({ valid: false, reason: "No invite code provided" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: invite, error } = await supabase
        .from("waitlist")
        .select("id, is_approved, used_at")
        .eq("invite_code", invite_code.trim().toLowerCase())
        .maybeSingle();

      if (error || !invite) {
        return new Response(JSON.stringify({ valid: false, reason: "Invalid invite code" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (invite.used_at) {
        return new Response(JSON.stringify({ valid: false, reason: "This invite code has already been used" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!invite.is_approved) {
        return new Response(JSON.stringify({ valid: false, reason: "This invite code has not been approved yet" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ valid: true, invite_id: invite.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "redeem") {
      // Mark an invite code as used
      const { invite_id } = await req.json().catch(() => ({ invite_id: null }));
      const id = invite_id || (await req.json()).invite_id;
      
      if (!invite_code) {
        return new Response(JSON.stringify({ error: "invite_code required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error } = await supabase
        .from("waitlist")
        .update({ used_at: new Date().toISOString() })
        .eq("invite_code", invite_code.trim().toLowerCase())
        .is("used_at", null);

      if (error) throw error;

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "join_waitlist") {
      // Add email to waitlist (public roadmap signup)
      if (!email?.trim()) {
        return new Response(JSON.stringify({ error: "Email required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error } = await supabase
        .from("waitlist")
        .insert({ email: email.trim() });

      if (error?.code === "23505") {
        return new Response(JSON.stringify({ already_exists: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (error) throw error;

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("validate-invite error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
