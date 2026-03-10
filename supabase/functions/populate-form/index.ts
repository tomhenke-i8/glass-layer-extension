import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { fields, page_url, page_title, domain } = await req.json();

    if (!fields || !Array.isArray(fields) || fields.length === 0) {
      return new Response(JSON.stringify({ error: "No fields provided" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 1: Build search context from field descriptors
    const fieldDescriptors = fields.map((f: any) => ({
      id: f.id || f.name || f.label || "",
      name: f.name || "",
      label: f.label || "",
      placeholder: f.placeholder || "",
      type: f.type || "text",
      autocomplete: f.autocomplete || "",
      ariaLabel: f.ariaLabel || "",
    }));

    // Step 2: Use AI to classify what each field needs
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const classificationPrompt = `You are a form field classifier for an AI-powered auto-fill system. Given these form fields from "${page_title}" (${domain}), classify each field and determine what type of data it needs.

Form fields:
${JSON.stringify(fieldDescriptors, null, 2)}

For each field, determine:
1. The semantic category (name, email, phone, address, company, ein, vin, policy, order, reference, case_number, mrn, routing, course, date, custom)
2. The specific sub-type (e.g., "first_name", "last_name", "full_name", "street", "city", "state", "zip", "country")
3. A natural language search query to find the best matching value from the user's memory

Return classifications for ALL fields.`;

    const classifyResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: "You are a form field classifier. Return structured classifications." },
          { role: "user", content: classificationPrompt },
        ],
        tools: [{
          type: "function",
          function: {
            name: "classify_fields",
            description: "Classify form fields into semantic categories for auto-fill matching",
            parameters: {
              type: "object",
              properties: {
                classifications: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      field_id: { type: "string", description: "The field id/name from the input" },
                      category: { type: "string", enum: ["name", "email", "phone", "address", "company", "ein", "vin", "policy", "order", "reference", "case_number", "mrn", "routing", "course", "date", "ssn", "account_number", "custom", "unknown"] },
                      sub_type: { type: "string", description: "Specific sub-type like first_name, street, city, etc." },
                      search_query: { type: "string", description: "Natural language query to search behavioral memory" },
                      confidence: { type: "number", description: "0-1 confidence in classification" },
                    },
                    required: ["field_id", "category", "sub_type", "search_query", "confidence"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["classifications"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "classify_fields" } },
      }),
    });

    if (!classifyResp.ok) {
      const status = classifyResp.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, try again later" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI classification failed: ${status}`);
    }

    const classifyData = await classifyResp.json();
    const toolCall = classifyData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No classification returned");

    const { classifications } = JSON.parse(toolCall.function.arguments);

    // Step 3: Query behavioral_memory and entities for each classification
    const suggestions: any[] = [];

    for (const cls of classifications) {
      if (cls.category === "unknown" || cls.confidence < 0.3) {
        suggestions.push({ field_id: cls.field_id, candidates: [], category: cls.category });
        continue;
      }

      // Query behavioral_memory for matching values
      const typeMap: Record<string, string[]> = {
        name: ["name"],
        email: ["email"],
        phone: ["phone"],
        address: ["address"],
        company: ["company"],
        ein: ["ein"],
        vin: ["vin"],
        policy: ["policy"],
        order: ["order"],
        reference: ["reference"],
        case_number: ["case_number"],
        mrn: ["mrn"],
        routing: ["routing"],
        course: ["course"],
        ssn: ["ssn"],
        account_number: ["account_number"],
        date: ["date"],
      };

      const matchTypes = typeMap[cls.category] || [cls.category];
      
      // Search behavioral_memory
      const { data: memories } = await supabase
        .from("behavioral_memory")
        .select("id, value, type, label, domain, field_name, captured_at, source_title")
        .eq("user_id", user.id)
        .in("type", matchTypes)
        .order("captured_at", { ascending: false })
        .limit(10);

      // Search entities for richer matches
      const { data: entities } = await supabase
        .from("entities")
        .select("id, canonical_name, entity_type, attributes, aliases, mention_count, last_seen_at")
        .eq("user_id", user.id)
        .eq("entity_type", cls.category === "name" ? "person" : cls.category === "company" ? "organization" : cls.category)
        .order("mention_count", { ascending: false })
        .limit(5);

      // Build candidates from both sources, deduplicated
      const candidateMap = new Map<string, any>();

      // Behavioral memory candidates
      for (const m of (memories || [])) {
        const key = m.value.toLowerCase().trim();
        if (!candidateMap.has(key)) {
          candidateMap.set(key, {
            value: m.value,
            source: "memory",
            type: m.type,
            label: m.label || m.field_name,
            domain: m.domain,
            recency: m.captured_at,
            source_title: m.source_title,
            confidence: 0.8,
          });
        }
      }

      // Entity candidates (higher confidence due to knowledge graph)
      for (const e of (entities || [])) {
        const key = e.canonical_name.toLowerCase().trim();
        if (!candidateMap.has(key)) {
          candidateMap.set(key, {
            value: e.canonical_name,
            source: "entity",
            type: e.entity_type,
            label: e.entity_type,
            aliases: e.aliases,
            mention_count: e.mention_count,
            last_seen: e.last_seen_at,
            confidence: 0.9,
          });
        } else {
          // Boost confidence if found in both
          candidateMap.get(key)!.confidence = 0.95;
        }

        // Extract sub-attributes (e.g., email from person entity attributes)
        if (e.attributes && typeof e.attributes === "object") {
          const attrs = e.attributes as Record<string, any>;
          if (cls.sub_type && attrs[cls.sub_type]) {
            const attrKey = String(attrs[cls.sub_type]).toLowerCase().trim();
            if (!candidateMap.has(attrKey)) {
              candidateMap.set(attrKey, {
                value: String(attrs[cls.sub_type]),
                source: "entity_attribute",
                type: cls.category,
                label: `${e.canonical_name}'s ${cls.sub_type}`,
                confidence: 0.92,
              });
            }
          }
        }
      }

      // Sort by confidence then recency
      const candidates = Array.from(candidateMap.values())
        .sort((a, b) => (b.confidence - a.confidence) || 
          (new Date(b.recency || b.last_seen || 0).getTime() - new Date(a.recency || a.last_seen || 0).getTime()))
        .slice(0, 5);

      suggestions.push({
        field_id: cls.field_id,
        category: cls.category,
        sub_type: cls.sub_type,
        candidates,
      });
    }

    // Step 4: If we have domain context, check for domain-specific memory patterns
    let domainHint = null;
    if (domain) {
      const { data: domainMemories } = await supabase
        .from("behavioral_memory")
        .select("type, value, field_name, label")
        .eq("user_id", user.id)
        .eq("domain", domain)
        .order("captured_at", { ascending: false })
        .limit(20);

      if (domainMemories && domainMemories.length > 0) {
        domainHint = {
          domain,
          previous_entries: domainMemories.length,
          types_used: [...new Set(domainMemories.map(m => m.type))],
        };
      }
    }

    return new Response(JSON.stringify({
      suggestions,
      domain_context: domainHint,
      field_count: fields.length,
      matched_count: suggestions.filter(s => s.candidates.length > 0).length,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("populate-form error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
