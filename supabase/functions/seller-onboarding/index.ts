import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: req.headers.get("Authorization")! } } }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, { apiVersion: "2023-10-16" });
    const { action } = await req.json();
    const origin = req.headers.get("origin") || "https://glassai.lovable.app";

    if (action === "create_account") {
      // Check if user already has a Connect account
      const { data: profile } = await supabaseClient
        .from("profiles")
        .select("stripe_connect_id")
        .eq("user_id", user.id)
        .single();

      let accountId = profile?.stripe_connect_id;

      if (accountId) {
        // Check if account is already active
        const account = await stripe.accounts.retrieve(accountId);
        if (account.charges_enabled && account.payouts_enabled) {
          return new Response(JSON.stringify({ status: "active", account_id: accountId }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } else {
        // Create new Express account
        const account = await stripe.accounts.create({
          type: "express",
          email: user.email,
          metadata: { user_id: user.id },
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true },
          },
        });
        accountId = account.id;

        // Store in profiles
        await supabaseClient
          .from("profiles")
          .update({ stripe_connect_id: accountId } as any)
          .eq("user_id", user.id);
      }

      // Create onboarding link
      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${origin}/products?connect=refresh`,
        return_url: `${origin}/products?connect=complete`,
        type: "account_onboarding",
      });

      return new Response(JSON.stringify({ onboarding_url: accountLink.url, account_id: accountId }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "check_status") {
      const { data: profile } = await supabaseClient
        .from("profiles")
        .select("stripe_connect_id")
        .eq("user_id", user.id)
        .single();

      if (!profile?.stripe_connect_id) {
        return new Response(JSON.stringify({ status: "not_started" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const account = await stripe.accounts.retrieve(profile.stripe_connect_id);
      const status = account.charges_enabled && account.payouts_enabled ? "active" : "pending";

      return new Response(JSON.stringify({ status, account_id: profile.stripe_connect_id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unknown action: ${action}`);
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
