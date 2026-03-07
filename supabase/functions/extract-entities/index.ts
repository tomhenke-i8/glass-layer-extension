import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("authorization");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Extract user_id from JWT
    let userId: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      try {
        const payload = JSON.parse(atob(authHeader.slice(7).split(".")[1]));
        userId = payload.sub;
      } catch {}
    }
    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { memory_ids, text, context } = await req.json();
    const sb = createClient(SUPABASE_URL, SERVICE_KEY);

    // Gather text to extract from
    let extractionText = text || "";

    if (memory_ids?.length) {
      const { data: memories } = await sb
        .from("behavioral_memory")
        .select("id, value, label, domain, source_title, type")
        .eq("user_id", userId)
        .in("id", memory_ids);

      if (memories?.length) {
        extractionText += "\n\n" + memories
          .map((m: any) => `[${m.type}] ${m.label || ""}: ${m.value} (from ${m.domain || "unknown"})`)
          .join("\n");
      }
    }

    if (!extractionText.trim()) {
      return new Response(JSON.stringify({ entities: [], relationships: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Call Lovable AI for NER + relationship extraction
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an entity extraction engine for a Personal Knowledge Graph. Extract named entities and their relationships from the provided text.

For each entity, determine:
- entity_type: person, org, project, or topic
- canonical_name: the standardized name
- aliases: any alternate names/abbreviations
- attributes: key-value pairs of notable attributes

For relationships between entities, determine:
- from_entity: canonical name of source
- to_entity: canonical name of target  
- relationship_type: e.g. "works_at", "manages", "part_of", "related_to", "mentioned_with", "reports_to", "collaborates_with"
- strength: 0.0-1.0 confidence

Be precise. Only extract entities clearly mentioned. Merge duplicates by canonical name.`,
          },
          {
            role: "user",
            content: `Extract entities and relationships from:\n\n${extractionText.slice(0, 8000)}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_knowledge",
              description: "Extract entities and relationships from text",
              parameters: {
                type: "object",
                properties: {
                  entities: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        entity_type: { type: "string", enum: ["person", "org", "project", "topic"] },
                        canonical_name: { type: "string" },
                        aliases: { type: "array", items: { type: "string" } },
                        attributes: { type: "object" },
                      },
                      required: ["entity_type", "canonical_name"],
                    },
                  },
                  relationships: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        from_entity: { type: "string" },
                        to_entity: { type: "string" },
                        relationship_type: { type: "string" },
                        strength: { type: "number" },
                      },
                      required: ["from_entity", "to_entity", "relationship_type"],
                    },
                  },
                },
                required: ["entities", "relationships"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_knowledge" } },
      }),
    });

    if (!aiResponse.ok) {
      const status = aiResponse.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${status}`);
    }

    const aiData = await aiResponse.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      return new Response(JSON.stringify({ entities: [], relationships: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const extracted = JSON.parse(toolCall.function.arguments);
    const entityMap: Record<string, string> = {}; // canonical_name → entity_id

    // Upsert entities
    for (const ent of extracted.entities || []) {
      // Check if entity already exists
      const { data: existing } = await sb
        .from("entities")
        .select("id, mention_count, aliases")
        .eq("user_id", userId)
        .eq("canonical_name", ent.canonical_name)
        .eq("entity_type", ent.entity_type)
        .maybeSingle();

      if (existing) {
        // Update existing entity
        const mergedAliases = [...new Set([...(existing.aliases || []), ...(ent.aliases || [])])];
        await sb
          .from("entities")
          .update({
            mention_count: (existing.mention_count || 1) + 1,
            last_seen_at: new Date().toISOString(),
            aliases: mergedAliases,
            attributes: ent.attributes || {},
          })
          .eq("id", existing.id);
        entityMap[ent.canonical_name] = existing.id;
      } else {
        // Insert new entity
        const { data: newEnt } = await sb
          .from("entities")
          .insert({
            user_id: userId,
            entity_type: ent.entity_type,
            canonical_name: ent.canonical_name,
            aliases: ent.aliases || [],
            attributes: ent.attributes || {},
          })
          .select("id")
          .single();
        if (newEnt) entityMap[ent.canonical_name] = newEnt.id;
      }
    }

    // Upsert relationships
    const savedRels: any[] = [];
    for (const rel of extracted.relationships || []) {
      const fromId = entityMap[rel.from_entity];
      const toId = entityMap[rel.to_entity];
      if (!fromId || !toId) continue;

      const { data: existingRel } = await sb
        .from("entity_relationships")
        .select("id, observation_count, strength")
        .eq("user_id", userId)
        .eq("from_entity_id", fromId)
        .eq("to_entity_id", toId)
        .eq("relationship_type", rel.relationship_type)
        .maybeSingle();

      if (existingRel) {
        const newStrength = Math.min(1, (existingRel.strength + (rel.strength || 0.5)) / 2 + 0.05);
        await sb
          .from("entity_relationships")
          .update({
            observation_count: (existingRel.observation_count || 1) + 1,
            last_observed_at: new Date().toISOString(),
            strength: newStrength,
          })
          .eq("id", existingRel.id);
        savedRels.push({ id: existingRel.id, updated: true });
      } else {
        const { data: newRel } = await sb
          .from("entity_relationships")
          .insert({
            user_id: userId,
            from_entity_id: fromId,
            to_entity_id: toId,
            relationship_type: rel.relationship_type,
            strength: rel.strength || 0.5,
          })
          .select("id")
          .single();
        if (newRel) savedRels.push({ id: newRel.id, created: true });
      }
    }

    // Link memories to entities
    if (memory_ids?.length) {
      for (const memId of memory_ids) {
        for (const [, entityId] of Object.entries(entityMap)) {
          await sb.from("memory_entities").upsert(
            { user_id: userId, memory_id: memId, entity_id: entityId as string },
            { onConflict: "memory_id,entity_id" }
          );
        }
      }
    }

    return new Response(
      JSON.stringify({
        entities: Object.entries(entityMap).map(([name, id]) => ({ name, id })),
        relationships: savedRels,
        extracted_count: {
          entities: extracted.entities?.length || 0,
          relationships: extracted.relationships?.length || 0,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("extract-entities error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
