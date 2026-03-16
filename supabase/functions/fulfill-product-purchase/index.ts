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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { session_id, listing_id } = await req.json();

    if (!session_id || !listing_id) {
      return new Response(JSON.stringify({ error: "session_id and listing_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify Stripe session
    let buyerEmail = "";
    if (stripeKey) {
      const sessionRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${session_id}`,
        { headers: { Authorization: `Bearer ${stripeKey}` } }
      );
      const session = await sessionRes.json();
      if (session.payment_status !== "paid") {
        return new Response(JSON.stringify({ error: "Payment not completed" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      buyerEmail = session.customer_details?.email || session.customer_email || "";
    }

    // Fetch listing
    const { data: listing, error: listingErr } = await supabase
      .from("product_listings")
      .select("*")
      .eq("id", listing_id)
      .single();

    if (listingErr || !listing) {
      return new Response(JSON.stringify({ error: "Listing not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Calculate commission
    const platformFeeCents = Math.round(listing.price_cents * 0.25);
    const sellerEarningCents = listing.price_cents - platformFeeCents;

    // Check if buyer already has an account
    let buyerUserId: string | null = null;
    let accountCreated = false;

    if (buyerEmail) {
      // Try to find existing user
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const existingUser = existingUsers?.users?.find(
        (u: any) => u.email?.toLowerCase() === buyerEmail.toLowerCase()
      );

      if (existingUser) {
        buyerUserId = existingUser.id;
      } else {
        // Auto-create account with random password (they'll reset it)
        const tempPassword = crypto.randomUUID().slice(0, 16) + "Aa1!";
        const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
          email: buyerEmail,
          password: tempPassword,
          email_confirm: true,
          user_metadata: {
            source: "product_purchase",
            first_product: listing.title,
            referred_by_seller: listing.seller_id,
          },
        });

        if (!createErr && newUser?.user) {
          buyerUserId = newUser.user.id;
          accountCreated = true;
          console.log(`Auto-created account for buyer: ${buyerEmail}`);

          // Send password reset so they can set their own password
          await supabase.auth.admin.generateLink({
            type: "recovery",
            email: buyerEmail,
          });
        }
      }
    }

    // Create purchase record
    const { data: purchase, error: purchaseErr } = await supabase
      .from("product_purchases")
      .insert({
        listing_id: listing.id,
        buyer_email: buyerEmail,
        buyer_user_id: buyerUserId,
        seller_id: listing.seller_id,
        amount_cents: listing.price_cents,
        platform_fee_cents: platformFeeCents,
        seller_earning_cents: sellerEarningCents,
        currency: listing.currency || "usd",
        stripe_payment_id: session_id,
        status: "completed",
        is_recurring: listing.is_recurring || false,
        buyer_account_created: accountCreated,
        unlocked_page_id: listing.source_shared_page_id,
      })
      .select()
      .single();

    if (purchaseErr) {
      console.error("Purchase insert error:", purchaseErr);
    }

    // Update listing purchase count
    await supabase
      .from("product_listings")
      .update({
        purchase_count: (listing.purchase_count || 0) + 1,
      })
      .eq("id", listing.id);

    // If buyer has an account, create a user_creation entry so the report shows in their dashboard
    if (buyerUserId && listing.source_shared_page_id) {
      const { data: sharedPage } = await supabase
        .from("shared_pages")
        .select("*")
        .eq("id", listing.source_shared_page_id)
        .single();

      if (sharedPage) {
        await supabase.from("user_creations").insert({
          user_id: buyerUserId,
          title: `${listing.title} (Purchased)`,
          creation_type: "page",
          content: sharedPage.content,
          status: "published",
          shared_page_id: sharedPage.id,
          share_url: `/s/${sharedPage.slug}`,
        } as any);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        purchase_id: purchase?.id,
        buyer_account_created: accountCreated,
        buyer_email: buyerEmail,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Purchase fulfillment error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Fulfillment failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
