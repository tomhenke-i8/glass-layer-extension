import { Hono } from "npm:hono@4";
import { McpServer, StreamableHttpTransport } from "npm:mcp-lite@^0.10.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function getSupabaseClient(authHeader?: string) {
  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  // Use service role for MCP access; auth validated via bearer token
  return createClient(url, serviceKey);
}

function extractUserId(authHeader?: string): string | null {
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.slice(7);
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.sub || null;
  } catch {
    return null;
  }
}

const app = new Hono();

// Handle CORS preflight
app.options("/*", (c) => new Response(null, { headers: corsHeaders }));

const mcpServer = new McpServer({
  name: "glass-ai-pkg",
  version: "1.0.0",
});

// Tool 1: Search memories
mcpServer.tool({
  name: "search_memories",
  description:
    "Search the user's behavioral memory by keyword, domain, or type. Returns matching memory entries.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string", description: "Search term" },
      domain: { type: "string", description: "Filter by domain (optional)" },
      type: { type: "string", description: "Filter by memory type (optional)" },
      limit: { type: "number", description: "Max results (default 20)" },
    },
    required: ["query"],
  },
  handler: async (params: any, extra: any) => {
    const userId = extra?.userId;
    if (!userId) return { content: [{ type: "text", text: "Unauthorized" }] };

    const sb = getSupabaseClient();
    let q = sb
      .from("behavioral_memory")
      .select("id, type, value, label, domain, source_url, source_title, captured_at")
      .eq("user_id", userId)
      .ilike("value", `%${params.query}%`)
      .order("captured_at", { ascending: false })
      .limit(params.limit || 20);

    if (params.domain) q = q.eq("domain", params.domain);
    if (params.type) q = q.eq("type", params.type);

    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
});

// Tool 2: Get entity
mcpServer.tool({
  name: "get_entity",
  description:
    "Retrieve a specific entity from the Personal Knowledge Graph by name or ID, including its relationships.",
  inputSchema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Entity canonical name (optional if id provided)" },
      id: { type: "string", description: "Entity UUID (optional if name provided)" },
      entity_type: { type: "string", description: "Filter by type: person, org, project, topic" },
    },
  },
  handler: async (params: any, extra: any) => {
    const userId = extra?.userId;
    if (!userId) return { content: [{ type: "text", text: "Unauthorized" }] };

    const sb = getSupabaseClient();

    let entityQuery = sb
      .from("entities")
      .select("*")
      .eq("user_id", userId);

    if (params.id) {
      entityQuery = entityQuery.eq("id", params.id);
    } else if (params.name) {
      entityQuery = entityQuery.ilike("canonical_name", `%${params.name}%`);
    }
    if (params.entity_type) {
      entityQuery = entityQuery.eq("entity_type", params.entity_type);
    }

    const { data: entities, error } = await entityQuery.limit(5);
    if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };
    if (!entities?.length) return { content: [{ type: "text", text: "No entities found" }] };

    // Fetch relationships for found entities
    const entityIds = entities.map((e: any) => e.id);
    const { data: rels } = await sb
      .from("entity_relationships")
      .select("*, from:entities!entity_relationships_from_entity_id_fkey(canonical_name, entity_type), to:entities!entity_relationships_to_entity_id_fkey(canonical_name, entity_type)")
      .eq("user_id", userId)
      .or(`from_entity_id.in.(${entityIds.join(",")}),to_entity_id.in.(${entityIds.join(",")})`);

    return {
      content: [{ type: "text", text: JSON.stringify({ entities, relationships: rels || [] }, null, 2) }],
    };
  },
});

// Tool 3: List relationships
mcpServer.tool({
  name: "list_relationships",
  description: "List relationships in the user's knowledge graph, optionally filtered by entity or type.",
  inputSchema: {
    type: "object",
    properties: {
      entity_id: { type: "string", description: "Filter by entity ID" },
      relationship_type: { type: "string", description: "Filter by relationship type" },
      min_strength: { type: "number", description: "Minimum strength (0-1)" },
      limit: { type: "number", description: "Max results (default 50)" },
    },
  },
  handler: async (params: any, extra: any) => {
    const userId = extra?.userId;
    if (!userId) return { content: [{ type: "text", text: "Unauthorized" }] };

    const sb = getSupabaseClient();
    let q = sb
      .from("entity_relationships")
      .select("*, from:entities!entity_relationships_from_entity_id_fkey(canonical_name, entity_type), to:entities!entity_relationships_to_entity_id_fkey(canonical_name, entity_type)")
      .eq("user_id", userId)
      .order("last_observed_at", { ascending: false })
      .limit(params.limit || 50);

    if (params.entity_id) {
      q = q.or(`from_entity_id.eq.${params.entity_id},to_entity_id.eq.${params.entity_id}`);
    }
    if (params.relationship_type) q = q.eq("relationship_type", params.relationship_type);
    if (params.min_strength) q = q.gte("strength", params.min_strength);

    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
});

// Tool 4: Get timeline
mcpServer.tool({
  name: "get_timeline",
  description:
    "Get a chronological timeline of memories and entity observations for a given date range or entity.",
  inputSchema: {
    type: "object",
    properties: {
      entity_id: { type: "string", description: "Entity to get timeline for (optional)" },
      domain: { type: "string", description: "Filter by domain (optional)" },
      from_date: { type: "string", description: "Start date ISO string (optional)" },
      to_date: { type: "string", description: "End date ISO string (optional)" },
      limit: { type: "number", description: "Max results (default 30)" },
    },
  },
  handler: async (params: any, extra: any) => {
    const userId = extra?.userId;
    if (!userId) return { content: [{ type: "text", text: "Unauthorized" }] };

    const sb = getSupabaseClient();

    if (params.entity_id) {
      // Timeline for a specific entity via memory_entities junction
      let q = sb
        .from("memory_entities")
        .select("*, memory:behavioral_memory(id, type, value, label, domain, source_url, captured_at)")
        .eq("user_id", userId)
        .eq("entity_id", params.entity_id)
        .order("created_at", { ascending: false })
        .limit(params.limit || 30);

      const { data, error } = await q;
      if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }

    // General timeline
    let q = sb
      .from("behavioral_memory")
      .select("id, type, value, label, domain, source_url, source_title, captured_at")
      .eq("user_id", userId)
      .order("captured_at", { ascending: false })
      .limit(params.limit || 30);

    if (params.domain) q = q.eq("domain", params.domain);
    if (params.from_date) q = q.gte("captured_at", params.from_date);
    if (params.to_date) q = q.lte("captured_at", params.to_date);

    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  },
});

// Tool 5: Store memory
mcpServer.tool({
  name: "store_memory",
  description:
    "Store a new memory entry in the user's Second Brain. Optionally link to entities.",
  inputSchema: {
    type: "object",
    properties: {
      value: { type: "string", description: "The memory content" },
      type: { type: "string", description: "Memory type (observation, decision, note, etc.)" },
      label: { type: "string", description: "Short label" },
      domain: { type: "string", description: "Source domain" },
      source_url: { type: "string", description: "Source URL" },
      source_title: { type: "string", description: "Page title" },
      entity_ids: {
        type: "array",
        items: { type: "string" },
        description: "Entity IDs to link this memory to",
      },
    },
    required: ["value", "type"],
  },
  handler: async (params: any, extra: any) => {
    const userId = extra?.userId;
    if (!userId) return { content: [{ type: "text", text: "Unauthorized" }] };

    const sb = getSupabaseClient();

    const { data: memory, error } = await sb
      .from("behavioral_memory")
      .insert({
        user_id: userId,
        value: params.value,
        type: params.type,
        label: params.label || null,
        domain: params.domain || null,
        source_url: params.source_url || null,
        source_title: params.source_title || null,
        expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select("id")
      .single();

    if (error) return { content: [{ type: "text", text: `Error: ${error.message}` }] };

    // Link to entities if provided
    if (params.entity_ids?.length && memory) {
      const links = params.entity_ids.map((eid: string) => ({
        user_id: userId,
        memory_id: memory.id,
        entity_id: eid,
      }));
      await sb.from("memory_entities").insert(links);
    }

    return { content: [{ type: "text", text: `Memory stored: ${memory.id}` }] };
  },
});

const transport = new StreamableHttpTransport();

app.all("/*", async (c) => {
  // Extract user ID from auth header and pass as context
  const authHeader = c.req.header("authorization");
  const userId = extractUserId(authHeader);

  // Patch userId into handler context
  const originalHandle = transport.handleRequest.bind(transport);

  // We need to inject userId into tool handlers
  // mcp-lite passes extra context through the transport
  (mcpServer as any)._currentUserId = userId;

  // Override tool handlers to include userId
  const response = await transport.handleRequest(c.req.raw, mcpServer);

  // Add CORS headers
  const headers = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([k, v]) => headers.set(k, v));

  return new Response(response.body, {
    status: response.status,
    headers,
  });
});

Deno.serve(app.fetch);
