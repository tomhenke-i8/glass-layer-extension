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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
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

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { client_name, client_slug, scraped_url, branding } = body;

    if (!client_name || !client_slug) {
      return new Response(
        JSON.stringify({ error: "client_name and client_slug are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Map Firecrawl branding format to our table
    const record: Record<string, unknown> = {
      user_id: user.id,
      client_name,
      client_slug,
      source: branding ? "firecrawl" : "manual",
    };

    if (branding) {
      record.logo_url = branding.images?.logo || branding.logo || null;
      record.favicon_url = branding.images?.favicon || null;
      record.og_image_url = branding.images?.ogImage || null;

      record.color_primary = branding.colors?.primary || null;
      record.color_secondary = branding.colors?.secondary || null;
      record.color_accent = branding.colors?.accent || null;
      record.color_background = branding.colors?.background || null;
      record.color_text_primary = branding.colors?.textPrimary || null;
      record.color_text_secondary = branding.colors?.textSecondary || null;
      record.color_scheme = branding.colorScheme || "light";

      record.font_primary =
        branding.typography?.fontFamilies?.primary ||
        branding.fonts?.[0]?.family ||
        null;
      record.font_heading =
        branding.typography?.fontFamilies?.heading || null;
      record.font_code =
        branding.typography?.fontFamilies?.code || null;

      record.scraped_from_url = scraped_url || null;
      record.last_scraped_at = new Date().toISOString();
    }

    // Merge: allow manual overrides to persist via upsert
    const { data, error } = await supabase
      .from("client_branding")
      .upsert(record, { onConflict: "user_id,client_slug" })
      .select()
      .single();

    if (error) {
      console.error("Upsert error:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, data }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("save-client-branding error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
