import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url, mode = "scrape", options } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ success: false, error: "URL is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: "Firecrawl connector not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
      formattedUrl = `https://${formattedUrl}`;
    }

    console.log(`Analyze page [${mode}]:`, formattedUrl);

    let endpoint: string;
    let body: Record<string, unknown>;

    switch (mode) {
      case "map":
        // Discover all URLs on a site — useful for understanding site structure
        endpoint = "https://api.firecrawl.dev/v1/map";
        body = {
          url: formattedUrl,
          search: options?.search,
          limit: options?.limit || 100,
          includeSubdomains: options?.includeSubdomains ?? false,
        };
        break;

      case "search":
        // Web search with optional scraping — useful for finding related pages
        endpoint = "https://api.firecrawl.dev/v1/search";
        body = {
          query: options?.query || formattedUrl,
          limit: options?.limit || 5,
          scrapeOptions: { formats: ["markdown"] },
        };
        break;

      case "scrape":
      default:
        // Primary mode: scrape a single page for content + structure
        endpoint = "https://api.firecrawl.dev/v1/scrape";
        body = {
          url: formattedUrl,
          formats: options?.formats || ["markdown", "links"],
          onlyMainContent: options?.onlyMainContent ?? true,
          waitFor: options?.waitFor,
        };
        break;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Firecrawl API error:", response.status, data);
      return new Response(
        JSON.stringify({ success: false, error: data.error || `Firecrawl error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Page analysis [${mode}] successful`);

    // Normalize response — Firecrawl v1 nests content in data.data for scrape
    const result = mode === "scrape"
      ? {
          success: true,
          markdown: data.data?.markdown || data.markdown,
          links: data.data?.links || data.links || [],
          metadata: data.data?.metadata || data.metadata,
        }
      : { success: true, ...data };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("analyze-page error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
