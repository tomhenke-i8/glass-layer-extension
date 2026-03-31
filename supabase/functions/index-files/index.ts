import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { user_id, files } = await req.json();

    if (!user_id || !files?.length) {
      return new Response(JSON.stringify({ error: "user_id and files[] required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Each file: { path, name, content, extension, size_bytes }
    // Batch summarize with AI
    const truncatedFiles = files.slice(0, 20).map((f: any) => ({
      name: f.name,
      path: f.path,
      extension: f.extension,
      // Truncate content to prevent token overflow
      content: (f.content || "").substring(0, 3000),
    }));

    const aiResponse = await fetch("https://api.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("LOVABLE_API_KEY")}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a file indexer for Glass AI's Second Brain. Given local file contents, extract key information for semantic search.

For each file return a JSON object with:
- file_name: string
- file_path: string
- summary: string (1-2 sentence summary of the file's content/purpose)
- key_entities: string[] (names, dates, projects, topics found)
- category: "document" | "code" | "data" | "notes" | "correspondence" | "other"

Return a JSON array. Focus on searchable, meaningful content. Skip binary/empty files. Return ONLY valid JSON.`,
          },
          {
            role: "user",
            content: JSON.stringify(truncatedFiles),
          },
        ],
        temperature: 0.2,
        max_tokens: 3000,
      }),
    });

    if (!aiResponse.ok) {
      throw new Error(`AI indexing failed: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const raw = aiData.choices?.[0]?.message?.content || "[]";
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const indexed = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(); // 60-day retention

    const records = indexed.map((item: any) => ({
      user_id,
      type: "local_file",
      label: item.summary || item.file_name,
      value: JSON.stringify({
        summary: item.summary,
        key_entities: item.key_entities,
        category: item.category,
      }),
      field_name: item.category || "document",
      field_type: "file_index",
      source_title: item.file_name,
      source_url: `file://${item.file_path}`,
      domain: "local_files",
      captured_at: now,
      expires_at: expiresAt,
      embedding_text: `File: ${item.file_name}. ${item.summary}. Entities: ${(item.key_entities || []).join(", ")}`,
    }));

    if (records.length > 0) {
      const { error: insertErr } = await supabase
        .from("behavioral_memory")
        .insert(records);
      if (insertErr) throw insertErr;
    }

    return new Response(
      JSON.stringify({
        success: true,
        files_indexed: records.length,
        categories: [...new Set(indexed.map((i: any) => i.category))],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
