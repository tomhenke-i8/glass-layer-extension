import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { generateEmbedding, buildEmbeddingText } from "../_shared/generate-embedding.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Satellite Sync — Canonical Brain Integration Endpoint
 *
 * Allows satellite apps (PortalHub, Toolkit, etc.) to write-through
 * knowledge to Glass AI's canonical shared_memory store.
 *
 * Actions: upsert, delete, batch, search
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Auth — validate JWT from any SSO-connected app
    const authHeader = req.headers.get("authorization") || "";
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ── UPSERT: Create or update a knowledge record ──
    if (action === "upsert") {
      const { content, title, source_app, source_project_id, source_artifact_id, tags, category, summary, event_type } = body;

      if (!content || !source_app) {
        return new Response(JSON.stringify({ error: "content and source_app are required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Build payload for shared_memory
      const payload = {
        title: title || "",
        description: content.substring(0, 500),
        content_full: content,
        tags: tags || [],
        category: category || null,
        summary: summary || null,
      };

      // Generate embedding for vector search
      const embeddingText = buildEmbeddingText(payload, event_type);
      const embedding = await generateEmbedding(embeddingText);

      // Generate hash for dedup (fallback when source_artifact_id not provided)
      const hashInput = `${user.id}:${source_app}:${source_artifact_id || content.substring(0, 200)}`;
      const encoder = new TextEncoder();
      const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(hashInput));
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const payloadHash = hashArray.map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);

      // Check if record exists (for source_artifact_id dedup)
      let existingId: string | null = null;
      if (source_artifact_id) {
        const { data: existing } = await supabase
          .from("shared_memory")
          .select("id")
          .eq("user_id", user.id)
          .eq("source_app", source_app)
          .eq("source_artifact_id", source_artifact_id)
          .limit(1);
        if (existing && existing.length > 0) {
          existingId = existing[0].id;
        }
      }

      if (existingId) {
        // Update existing
        const updateData: Record<string, unknown> = {
            event_type: event_type || "knowledge_note",
            payload,
            payload_hash: payloadHash,
            metadata: {
              source_project_id: source_project_id || null,
              updated_at: new Date().toISOString(),
              satellite_sync: true,
            },
          };
          if (embedding) updateData.embedding = JSON.stringify(embedding);

        const { error } = await supabase
          .from("shared_memory")
          .update(updateData)
          .eq("id", existingId);

        if (error) throw new Error(`Update failed: ${error.message}`);

        return new Response(JSON.stringify({ success: true, glass_id: existingId, action: "updated" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        // Insert new
        const insertData: Record<string, unknown> = {
            user_id: user.id,
            source_product: source_app,
            source_app,
            source_project_id: source_project_id || null,
            source_artifact_id: source_artifact_id || null,
            event_type: event_type || "knowledge_note",
            payload,
            payload_hash: payloadHash,
            metadata: {
              source_project_id: source_project_id || null,
              created_at: new Date().toISOString(),
              satellite_sync: true,
            },
          };
          if (embedding) insertData.embedding = JSON.stringify(embedding);

        const { data: inserted, error } = await supabase
          .from("shared_memory")
          .insert(insertData)
          .select("id")
          .single();

        if (error) throw new Error(`Insert failed: ${error.message}`);

        return new Response(JSON.stringify({ success: true, glass_id: inserted.id, action: "created" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // ── DELETE: Remove a record by source_artifact_id ──
    if (action === "delete") {
      const { source_app, source_artifact_id } = body;
      if (!source_app || !source_artifact_id) {
        return new Response(JSON.stringify({ error: "source_app and source_artifact_id required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error } = await supabase
        .from("shared_memory")
        .delete()
        .eq("user_id", user.id)
        .eq("source_app", source_app)
        .eq("source_artifact_id", source_artifact_id);

      if (error) throw new Error(`Delete failed: ${error.message}`);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── BATCH: Bulk upsert for migration (max 50 items) ──
    if (action === "batch") {
      const { items } = body;
      if (!Array.isArray(items) || items.length === 0) {
        return new Response(JSON.stringify({ results: [], processed: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const results = [];
      for (const item of items.slice(0, 50)) {
        try {
          // Recursively call upsert logic
          const upsertPayload = {
            ...item,
            source_app: item.source_app || "unknown",
          };

          const payload = {
            title: item.title || "",
            description: (item.content || "").substring(0, 500),
            content_full: item.content || "",
            tags: item.tags || [],
            category: item.category || null,
            summary: item.summary || null,
          };

          const hashInput = `${user.id}:${upsertPayload.source_app}:${item.source_artifact_id || (item.content || "").substring(0, 200)}`;
          const encoder = new TextEncoder();
          const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(hashInput));
          const hashArray = Array.from(new Uint8Array(hashBuffer));
          const payloadHash = hashArray.map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 40);

          // Generate embedding for batch item
          const batchEmbeddingText = buildEmbeddingText(payload, item.event_type);
          const batchEmbedding = await generateEmbedding(batchEmbeddingText);

          const upsertRecord: Record<string, unknown> = {
            user_id: user.id,
            source_product: upsertPayload.source_app,
            source_app: upsertPayload.source_app,
            source_project_id: item.source_project_id || null,
            source_artifact_id: item.source_artifact_id || null,
            event_type: item.event_type || "knowledge_note",
            payload,
            payload_hash: payloadHash,
            metadata: {
              source_project_id: item.source_project_id || null,
              batch_sync: true,
              synced_at: new Date().toISOString(),
            },
          };
          if (batchEmbedding) upsertRecord.embedding = JSON.stringify(batchEmbedding);

          const { data: inserted, error } = await supabase
            .from("shared_memory")
            .upsert(upsertRecord, { onConflict: "user_id,source_app,source_artifact_id" })
            .select("id")
            .single();

          if (error) {
            results.push({ source_artifact_id: item.source_artifact_id, error: error.message });
          } else {
            results.push({ source_artifact_id: item.source_artifact_id, glass_id: inserted.id, action: "upserted" });
          }
        } catch (e) {
          results.push({ source_artifact_id: item.source_artifact_id, error: e instanceof Error ? e.message : "Unknown" });
        }
      }

      return new Response(JSON.stringify({ results, processed: results.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── SEARCH: Vector similarity + text fallback ──
    if (action === "search") {
      const { query, filters, limit, threshold } = body;
      if (!query) {
        return new Response(JSON.stringify({ error: "query required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Try vector search first
      const queryEmbedding = await generateEmbedding(query);

      if (queryEmbedding) {
        // Vector similarity search via RPC
        const { data, error } = await supabase.rpc("match_shared_memory", {
          query_embedding: JSON.stringify(queryEmbedding),
          match_user_id: user.id,
          match_threshold: threshold || 0.5,
          match_count: limit || 20,
          filter_source_app: filters?.source_app || null,
          filter_event_type: filters?.event_type || null,
        });

        if (!error && data && data.length > 0) {
          return new Response(JSON.stringify({ results: data, count: data.length, search_type: "vector" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      // Fallback to text search if no embedding or no vector results
      let dbQuery = supabase
        .from("shared_memory")
        .select("id, event_type, payload, source_app, source_project_id, source_artifact_id, created_at, metadata")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(limit || 20);

      if (filters?.source_app) {
        dbQuery = dbQuery.eq("source_app", filters.source_app);
      }
      if (filters?.source_project_id) {
        dbQuery = dbQuery.eq("source_project_id", filters.source_project_id);
      }
      if (filters?.exclude_source_app) {
        dbQuery = dbQuery.neq("source_app", filters.exclude_source_app);
      }

      dbQuery = dbQuery.or(`payload->>title.ilike.%${query}%,payload->>description.ilike.%${query}%`);

      const { data, error } = await dbQuery;
      if (error) throw new Error(`Search failed: ${error.message}`);

      return new Response(JSON.stringify({ results: data || [], count: data?.length || 0, search_type: "text" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action. Use: upsert, delete, batch, search" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("satellite-sync error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
