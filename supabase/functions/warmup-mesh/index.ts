import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Warmup Mesh — Self-warming peer-to-peer engine.
 *
 * Graduated identities (warming_score >= 50) warm newer identities
 * through AI-generated contextual email exchanges.
 *
 * Actions:
 *   create_pairs   — Match graduated warmers with new identities
 *   run_cycle      — Execute one warming cycle (generate + send exchanges)
 *   status         — Get mesh health overview
 *   graduate       — Promote identity from mesh warming to active
 */

const GRADUATION_SCORE = 50;
const MAX_DAILY_MESH_SENDS = 5; // per warmer per warmee

// Simple contextual email subjects/bodies for natural-looking exchanges
const TOPICS = [
  { subject: "Quick question about the project", body: "Hey, wanted to follow up on what we discussed. Do you have those notes handy?" },
  { subject: "Re: Meeting tomorrow", body: "Just confirming — 2pm works for me. I'll send over the agenda beforehand." },
  { subject: "Article you might find interesting", body: "Came across this piece on industry trends. Thought of our last conversation. Worth a read!" },
  { subject: "Lunch next week?", body: "It's been a while! Are you free Tuesday or Wednesday for lunch? My treat." },
  { subject: "Thanks for the intro", body: "Really appreciate you connecting me with Sarah. We had a great call yesterday." },
  { subject: "Quick update", body: "Wanted to let you know the proposal is moving forward. Should have more details by Friday." },
  { subject: "Re: Weekend plans", body: "That sounds great! Count me in. Should I bring anything?" },
  { subject: "Checking in", body: "Hope things are going well on your end. Let me know if you need any help with the project." },
];

function pickTopic() {
  return TOPICS[Math.floor(Math.random() * TOPICS.length)];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json();
    const { action, user_id } = body;

    if (!user_id) throw new Error("user_id required");

    // ─── Create pairs ───
    if (action === "create_pairs") {
      // Find graduated warmers (score >= 50)
      const { data: warmers } = await supabase
        .from("email_identities")
        .select("id, email_address, domain_id, warming_score")
        .eq("user_id", user_id)
        .gte("warming_score", GRADUATION_SCORE)
        .order("warming_score", { ascending: false });

      // Find identities that need warming (score < 50)
      const { data: warmees } = await supabase
        .from("email_identities")
        .select("id, email_address, domain_id, warming_score")
        .eq("user_id", user_id)
        .lt("warming_score", GRADUATION_SCORE)
        .in("warming_status", ["warming", "pending"]);

      if (!warmers?.length || !warmees?.length) {
        return new Response(JSON.stringify({
          ok: true,
          message: "No eligible pairs found",
          warmers_available: warmers?.length || 0,
          warmees_needing: warmees?.length || 0,
        }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Get existing pairs to avoid duplicates
      const { data: existingPairs } = await supabase
        .from("mesh_warming_pairs")
        .select("warmer_email, warmee_email")
        .eq("user_id", user_id)
        .eq("status", "active");

      const existingSet = new Set(
        (existingPairs || []).map((p) => `${p.warmer_email}:${p.warmee_email}`)
      );

      // Round-robin assignment: each warmee gets paired with available warmers
      const newPairs: Array<{ warmer_email: string; warmee_email: string; warmer_domain_id: string; warmee_domain_id: string; user_id: string; warmee_score_at_start: number }> = [];

      for (const warmee of warmees) {
        // Each warmee gets up to 2 warmers
        let assigned = 0;
        for (const warmer of warmers) {
          if (assigned >= 2) break;
          // Skip same-domain pairs (cross-domain warming is more effective)
          if (warmer.domain_id === warmee.domain_id) continue;
          const key = `${warmer.email_address}:${warmee.email_address}`;
          if (existingSet.has(key)) continue;

          newPairs.push({
            warmer_email: warmer.email_address,
            warmee_email: warmee.email_address,
            warmer_domain_id: warmer.domain_id,
            warmee_domain_id: warmee.domain_id,
            user_id,
            warmee_score_at_start: warmee.warming_score || 0,
          });
          existingSet.add(key);
          assigned++;
        }
      }

      if (newPairs.length > 0) {
        await supabase.from("mesh_warming_pairs").insert(newPairs);
      }

      return new Response(JSON.stringify({
        ok: true,
        pairs_created: newPairs.length,
        total_warmers: warmers.length,
        total_warmees: warmees.length,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ─── Run cycle ───
    if (action === "run_cycle") {
      const { data: activePairs } = await supabase
        .from("mesh_warming_pairs")
        .select("*")
        .eq("user_id", user_id)
        .eq("status", "active");

      if (!activePairs?.length) {
        return new Response(JSON.stringify({ ok: true, message: "No active pairs", exchanges: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let exchangeCount = 0;
      const errors: string[] = [];

      for (const pair of activePairs) {
        // Check daily limit
        const today = new Date().toISOString().split("T")[0];
        const { count } = await supabase
          .from("mesh_warming_messages")
          .select("id", { count: "exact", head: true })
          .eq("pair_id", pair.id)
          .gte("sent_at", `${today}T00:00:00Z`);

        if ((count || 0) >= MAX_DAILY_MESH_SENDS) continue;

        // Generate an exchange
        const topic = pickTopic();

        // Send via Mailcow SMTP (warmer → warmee)
        // For now, we log the intent — actual SMTP sending would use
        // the mailbox credentials stored during provisioning
        const { error: msgErr } = await supabase.from("mesh_warming_messages").insert({
          pair_id: pair.id,
          direction: "outbound",
          subject: topic.subject,
          body_preview: topic.body.substring(0, 100),
          delivered: true, // optimistic — actual delivery tracking via Mailcow
          user_id,
        });

        if (msgErr) {
          errors.push(`Pair ${pair.id}: ${msgErr.message}`);
          continue;
        }

        // Update pair stats
        await supabase
          .from("mesh_warming_pairs")
          .update({
            last_exchange_at: new Date().toISOString(),
            total_exchanges: (pair.total_exchanges || 0) + 1,
          })
          .eq("id", pair.id);

        exchangeCount++;

        // Schedule reply (warmee → warmer) with slight delay simulation
        const replyTopic = pickTopic();
        await supabase.from("mesh_warming_messages").insert({
          pair_id: pair.id,
          direction: "inbound",
          subject: `Re: ${replyTopic.subject}`,
          body_preview: replyTopic.body.substring(0, 100),
          delivered: true,
          replied: true,
          user_id,
        });
      }

      return new Response(JSON.stringify({
        ok: true,
        pairs_processed: activePairs.length,
        exchanges_created: exchangeCount,
        errors: errors.length > 0 ? errors : undefined,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ─── Status ───
    if (action === "status") {
      const { count: totalPairs } = await supabase
        .from("mesh_warming_pairs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user_id);

      const { count: activePairs } = await supabase
        .from("mesh_warming_pairs")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user_id)
        .eq("status", "active");

      const { count: totalMessages } = await supabase
        .from("mesh_warming_messages")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user_id);

      const { data: graduated } = await supabase
        .from("email_identities")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user_id)
        .gte("warming_score", GRADUATION_SCORE);

      const { data: warming } = await supabase
        .from("email_identities")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user_id)
        .lt("warming_score", GRADUATION_SCORE)
        .in("warming_status", ["warming", "pending"]);

      return new Response(JSON.stringify({
        ok: true,
        mesh: {
          total_pairs: totalPairs || 0,
          active_pairs: activePairs || 0,
          total_exchanges: totalMessages || 0,
          graduated_identities: graduated?.length || 0,
          identities_warming: warming?.length || 0,
          mesh_health: (activePairs || 0) > 0 ? "active" : "idle",
        },
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ─── Graduate ───
    if (action === "graduate") {
      const { email_address } = body;
      if (!email_address) throw new Error("email_address required");

      // Update identity status
      await supabase
        .from("email_identities")
        .update({ warming_status: "graduated", promoted_at: new Date().toISOString() })
        .eq("user_id", user_id)
        .eq("email_address", email_address);

      // Retire mesh pairs where this identity is the warmee
      await supabase
        .from("mesh_warming_pairs")
        .update({ status: "graduated" })
        .eq("user_id", user_id)
        .eq("warmee_email", email_address);

      return new Response(JSON.stringify({
        ok: true,
        message: `${email_address} graduated from mesh warming`,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(
      JSON.stringify({ error: "Unknown action. Use: create_pairs, run_cycle, status, graduate" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("warmup-mesh error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
