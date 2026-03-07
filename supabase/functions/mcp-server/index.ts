import { Hono } from "npm:hono@4";
import { McpServer, StreamableHttpTransport } from "npm:mcp-lite@^0.10.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function getSupabaseClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}

function extractUserId(authHeader?: string): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const payload = JSON.parse(atob(authHeader.slice(7).split(".")[1]));
    return payload.sub || null;
  } catch { return null; }
}

// We store the current userId in a global so handlers can access it
let currentUserId: string | null = null;

const app = new Hono();
app.options("/*", () => new Response(null, { headers: corsHeaders }));

const mcp = new McpServer({ name: "glass-ai-pkg", version: "1.0.0" });

mcp.tool("search_memories", {
  description: "Search the user's behavioral memory by keyword, domain, or type.",
  inputSchema: {
    type: "object" as const,
    properties: {
      query: { type: "string", description: "Search term" },
      domain: { type: "string", description: "Filter by domain" },
      type: { type: "string", description: "Filter by memory type" },
      limit: { type: "number", description: "Max results (default 20)" },
    },
    required: ["query"],
  },
  handler: async (params: any) => {
    if (!currentUserId) return { content: [{ type: "text" as const, text: "Unauthorized" }] };
    const sb = getSupabaseClient();
    let q = sb.from("behavioral_memory")
      .select("id, type, value, label, domain, source_url, source_title, captured_at")
      .eq("user_id", currentUserId)
      .ilike("value", `%${params.query}%`)
      .order("captured_at", { ascending: false })
      .limit(params.limit || 20);
    if (params.domain) q = q.eq("domain", params.domain);
    if (params.type) q = q.eq("type", params.type);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  },
});

mcp.tool("get_entity", {
  description: "Retrieve an entity from the Personal Knowledge Graph by name or ID, with relationships.",
  inputSchema: {
    type: "object" as const,
    properties: {
      name: { type: "string", description: "Entity canonical name" },
      id: { type: "string", description: "Entity UUID" },
      entity_type: { type: "string", description: "person, org, project, topic" },
    },
  },
  handler: async (params: any) => {
    if (!currentUserId) return { content: [{ type: "text" as const, text: "Unauthorized" }] };
    const sb = getSupabaseClient();
    let q = sb.from("entities").select("*").eq("user_id", currentUserId);
    if (params.id) q = q.eq("id", params.id);
    else if (params.name) q = q.ilike("canonical_name", `%${params.name}%`);
    if (params.entity_type) q = q.eq("entity_type", params.entity_type);
    const { data: entities, error } = await q.limit(5);
    if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
    if (!entities?.length) return { content: [{ type: "text" as const, text: "No entities found" }] };
    const ids = entities.map((e: any) => e.id);
    const { data: rels } = await sb.from("entity_relationships").select("*")
      .eq("user_id", currentUserId)
      .or(`from_entity_id.in.(${ids.join(",")}),to_entity_id.in.(${ids.join(",")})`);
    return { content: [{ type: "text" as const, text: JSON.stringify({ entities, relationships: rels || [] }, null, 2) }] };
  },
});

mcp.tool("list_relationships", {
  description: "List relationships in the knowledge graph, optionally filtered.",
  inputSchema: {
    type: "object" as const,
    properties: {
      entity_id: { type: "string", description: "Filter by entity ID" },
      relationship_type: { type: "string", description: "Filter by type" },
      min_strength: { type: "number", description: "Min strength 0-1" },
      limit: { type: "number", description: "Max results (default 50)" },
    },
  },
  handler: async (params: any) => {
    if (!currentUserId) return { content: [{ type: "text" as const, text: "Unauthorized" }] };
    const sb = getSupabaseClient();
    let q = sb.from("entity_relationships").select("*")
      .eq("user_id", currentUserId)
      .order("last_observed_at", { ascending: false })
      .limit(params.limit || 50);
    if (params.entity_id) q = q.or(`from_entity_id.eq.${params.entity_id},to_entity_id.eq.${params.entity_id}`);
    if (params.relationship_type) q = q.eq("relationship_type", params.relationship_type);
    if (params.min_strength) q = q.gte("strength", params.min_strength);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  },
});

mcp.tool("get_timeline", {
  description: "Chronological timeline of memories for a date range or entity.",
  inputSchema: {
    type: "object" as const,
    properties: {
      entity_id: { type: "string", description: "Entity to get timeline for" },
      domain: { type: "string", description: "Filter by domain" },
      from_date: { type: "string", description: "Start date ISO" },
      to_date: { type: "string", description: "End date ISO" },
      limit: { type: "number", description: "Max results (default 30)" },
    },
  },
  handler: async (params: any) => {
    if (!currentUserId) return { content: [{ type: "text" as const, text: "Unauthorized" }] };
    const sb = getSupabaseClient();
    if (params.entity_id) {
      const { data, error } = await sb.from("memory_entities")
        .select("*, memory:behavioral_memory(id, type, value, label, domain, source_url, captured_at)")
        .eq("user_id", currentUserId).eq("entity_id", params.entity_id)
        .order("created_at", { ascending: false }).limit(params.limit || 30);
      if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
      return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
    }
    let q = sb.from("behavioral_memory")
      .select("id, type, value, label, domain, source_url, source_title, captured_at")
      .eq("user_id", currentUserId).order("captured_at", { ascending: false }).limit(params.limit || 30);
    if (params.domain) q = q.eq("domain", params.domain);
    if (params.from_date) q = q.gte("captured_at", params.from_date);
    if (params.to_date) q = q.lte("captured_at", params.to_date);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
    return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
  },
});

mcp.tool("store_memory", {
  description: "Store a new memory entry in the Second Brain, optionally linking to entities.",
  inputSchema: {
    type: "object" as const,
    properties: {
      value: { type: "string", description: "Memory content" },
      type: { type: "string", description: "Memory type" },
      label: { type: "string", description: "Short label" },
      domain: { type: "string", description: "Source domain" },
      source_url: { type: "string", description: "Source URL" },
      entity_ids: { type: "array", items: { type: "string" }, description: "Entity IDs to link" },
    },
    required: ["value", "type"],
  },
  handler: async (params: any) => {
    if (!currentUserId) return { content: [{ type: "text" as const, text: "Unauthorized" }] };
    const sb = getSupabaseClient();
    const { data: memory, error } = await sb.from("behavioral_memory").insert({
      user_id: currentUserId, value: params.value, type: params.type,
      label: params.label || null, domain: params.domain || null,
      source_url: params.source_url || null,
      expires_at: new Date(Date.now() + 90 * 86400000).toISOString(),
    }).select("id").single();
    if (error) return { content: [{ type: "text" as const, text: `Error: ${error.message}` }] };
    if (params.entity_ids?.length && memory) {
      await sb.from("memory_entities").insert(
        params.entity_ids.map((eid: string) => ({ user_id: currentUserId, memory_id: memory.id, entity_id: eid }))
      );
    }
    return { content: [{ type: "text" as const, text: `Memory stored: ${memory.id}` }] };
  },
});

const transport = new StreamableHttpTransport();

app.all("/*", async (c) => {
  currentUserId = extractUserId(c.req.header("authorization"));
  const response = await transport.handleRequest(c.req.raw, mcp);
  const headers = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([k, v]) => headers.set(k, v));
  return new Response(response.body, { status: response.status, headers });
});

Deno.serve(app.fetch);
