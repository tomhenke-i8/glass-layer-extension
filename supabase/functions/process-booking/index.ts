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

    const { bookingId } = await req.json();
    if (!bookingId) throw new Error("bookingId required");

    // Fetch booking with page details
    const { data: booking, error: bErr } = await supabase
      .from("bookings")
      .select("*, booking_pages(*)")
      .eq("id", bookingId)
      .single();

    if (bErr || !booking) throw new Error("Booking not found");

    const tasks: Promise<any>[] = [];

    // 1. If auto_create_deal and we have a campaign_contact_id, update contact status
    if (booking.campaign_contact_id) {
      tasks.push(
        supabase
          .from("campaign_contacts")
          .update({
            lead_status: "booked",
            meeting_booked_at: booking.scheduled_time,
            status: "booked",
          })
          .eq("id", booking.campaign_contact_id)
      );
    }

    // 2. Log audit event
    tasks.push(
      supabase.rpc("log_audit", {
        _user_id: booking.user_id,
        _action: "booking_created",
        _resource_type: "booking",
        _resource_id: booking.id,
        _metadata: {
          client_name: booking.client_name,
          client_email: booking.client_email,
          scheduled_time: booking.scheduled_time,
        },
      })
    );

    await Promise.all(tasks);

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("process-booking error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
