import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("Stripe not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { listing_id, success_url, cancel_url } = await req.json();

    if (!listing_id) {
      return new Response(JSON.stringify({ error: "listing_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch the listing
    const { data: listing, error: listingErr } = await supabase
      .from("product_listings")
      .select("*")
      .eq("id", listing_id)
      .eq("is_active", true)
      .single();

    if (listingErr || !listing) {
      return new Response(JSON.stringify({ error: "Listing not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate platform fee (25%)
    const platformFeeCents = Math.round(listing.price_cents * 0.25);

    // Get or create Stripe product
    let stripeProductId = listing.stripe_product_id;
    let stripePriceId = listing.stripe_price_id;

    if (!stripeProductId) {
      // Create Stripe product
      const productRes = await fetch("https://api.stripe.com/v1/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          name: listing.title,
          description: listing.description || `Report by Glass AI seller`,
          "metadata[listing_id]": listing.id,
          "metadata[seller_id]": listing.seller_id,
        }),
      });
      const product = await productRes.json();
      stripeProductId = product.id;

      // Create Stripe price
      const priceParams: Record<string, string> = {
        product: stripeProductId,
        unit_amount: String(listing.price_cents),
        currency: listing.currency || "usd",
      };

      if (listing.is_recurring) {
        priceParams["recurring[interval]"] = listing.recurring_interval || "month";
      }

      const priceRes = await fetch("https://api.stripe.com/v1/prices", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(priceParams),
      });
      const price = await priceRes.json();
      stripePriceId = price.id;

      // Save back to listing
      await supabase
        .from("product_listings")
        .update({
          stripe_product_id: stripeProductId,
          stripe_price_id: stripePriceId,
        })
        .eq("id", listing.id);
    }

    // Determine origin for redirect URLs
    const origin = req.headers.get("origin") || "https://innov8.healthcare";

    // Create Checkout Session
    const sessionParams: Record<string, string> = {
      "line_items[0][price]": stripePriceId!,
      "line_items[0][quantity]": "1",
      mode: listing.is_recurring ? "subscription" : "payment",
      success_url: success_url || `${origin}/purchase-success?listing=${listing.id}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancel_url || `${origin}/s/${listing.source_shared_page_id || listing.id}`,
      "metadata[listing_id]": listing.id,
      "metadata[seller_id]": listing.seller_id,
      "metadata[platform_fee_cents]": String(platformFeeCents),
      "payment_intent_data[metadata][listing_id]": listing.id,
      "payment_intent_data[metadata][seller_id]": listing.seller_id,
    };

    // Add application fee if not subscription
    if (!listing.is_recurring) {
      sessionParams["payment_intent_data[application_fee_amount]"] = String(platformFeeCents);
    }

    const sessionRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(sessionParams),
    });
    const session = await sessionRes.json();

    if (!session.url) {
      console.error("Stripe session error:", session);
      throw new Error(session.error?.message || "Failed to create checkout session");
    }

    // Increment view count
    await supabase
      .from("product_listings")
      .update({ view_count: (listing.view_count || 0) + 1 })
      .eq("id", listing.id);

    return new Response(JSON.stringify({ url: session.url, session_id: session.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Product checkout error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Checkout failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
