import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Insurance-related keywords to detect broker activity
const INSURANCE_KEYWORDS = [
  "insurance", "broker", "carrier", "policy", "premium", "renewal",
  "benefits", "underwriting", "claims", "deductible", "copay",
  "group health", "dental", "vision", "life insurance", "disability",
  "voluntary", "employer", "open enrollment", "plan design",
  "stop loss", "self-funded", "fully insured", "ancillary",
];

const HUB_THRESHOLD = 5;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: authError } = await supabase.auth.getClaims(token);
    if (authError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;

    // 1. Count contacts with insurance-related tags, titles, or notes
    const { data: contacts, error: contactsErr } = await supabase
      .from("contacts")
      .select("id, tags, title, notes, context")
      .eq("user_id", userId);

    if (contactsErr) throw contactsErr;

    const insuranceContacts = (contacts || []).filter((c) => {
      const searchable = [
        ...(c.tags || []),
        c.title || "",
        c.notes || "",
        c.context || "",
      ]
        .join(" ")
        .toLowerCase();
      return INSURANCE_KEYWORDS.some((kw) => searchable.includes(kw));
    });

    // 2. Count companies with insurance-related industry or notes
    const { data: companies, error: companiesErr } = await supabase
      .from("companies")
      .select("id, industry, notes, name")
      .eq("user_id", userId);

    if (companiesErr) throw companiesErr;

    const insuranceCompanies = (companies || []).filter((c) => {
      const searchable = [c.industry || "", c.notes || "", c.name || ""]
        .join(" ")
        .toLowerCase();
      return INSURANCE_KEYWORDS.some((kw) => searchable.includes(kw));
    });

    // 3. Count deals with insurance-related titles or notes
    const { data: deals, error: dealsErr } = await supabase
      .from("deals")
      .select("id, title, notes")
      .eq("user_id", userId);

    if (dealsErr) throw dealsErr;

    const insuranceDeals = (deals || []).filter((d) => {
      const searchable = [d.title || "", d.notes || ""].join(" ").toLowerCase();
      return INSURANCE_KEYWORDS.some((kw) => searchable.includes(kw));
    });

    // 4. Check behavioral memory for insurance domain signals
    const { data: memories, error: memErr } = await supabase
      .from("behavioral_memory")
      .select("id, domain, source_url")
      .eq("user_id", userId)
      .limit(200);

    if (memErr) throw memErr;

    const insuranceDomains = [
      "healthcare.gov", "cms.gov", "naic.org", "benefitfocus",
      "employeenavigator", "zywave", "ease", "efast2",
    ];

    const insuranceMemories = (memories || []).filter((m) => {
      const searchable = [m.domain || "", m.source_url || ""]
        .join(" ")
        .toLowerCase();
      return insuranceDomains.some((d) => searchable.includes(d));
    });

    // Deduplicate unique insurance client signals
    const uniqueSignals = new Set<string>();
    insuranceContacts.forEach((c) => uniqueSignals.add(`contact:${c.id}`));
    insuranceCompanies.forEach((c) => uniqueSignals.add(`company:${c.id}`));
    insuranceDeals.forEach((d) => uniqueSignals.add(`deal:${d.id}`));

    const signalCount = uniqueSignals.size;
    const memorySignals = insuranceMemories.length;
    const qualifies = signalCount >= HUB_THRESHOLD;

    // 5. If qualifies, write to shared_memory for ecosystem awareness
    if (qualifies) {
      const payloadHash = `hub-handoff-${userId}-${signalCount}`;

      // Check if we already emitted this signal recently (within 7 days)
      const { data: existing } = await supabase
        .from("shared_memory")
        .select("id")
        .eq("user_id", userId)
        .eq("payload_hash", payloadHash)
        .gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString())
        .limit(1);

      if (!existing || existing.length === 0) {
        await supabase.from("shared_memory").insert({
          user_id: userId,
          source_product: "Glass AI",
          event_type: "hub_handoff_qualified",
          payload: {
            signal_count: signalCount,
            memory_signals: memorySignals,
            insurance_contacts: insuranceContacts.length,
            insurance_companies: insuranceCompanies.length,
            insurance_deals: insuranceDeals.length,
          },
          payload_hash: payloadHash,
          metadata: { threshold: HUB_THRESHOLD, checked_at: new Date().toISOString() },
        });
      }
    }

    return new Response(
      JSON.stringify({
        qualifies,
        signal_count: signalCount,
        memory_signals: memorySignals,
        threshold: HUB_THRESHOLD,
        breakdown: {
          contacts: insuranceContacts.length,
          companies: insuranceCompanies.length,
          deals: insuranceDeals.length,
          domain_memories: insuranceMemories.length,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Hub handoff check error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
