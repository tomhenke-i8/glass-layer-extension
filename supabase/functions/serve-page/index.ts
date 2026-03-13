import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug");
    if (!slug) throw new Error("Missing slug parameter");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch the page
    const { data: page, error } = await supabase
      .from("shared_pages")
      .select("*")
      .eq("slug", slug)
      .eq("is_public", true)
      .single();

    if (error || !page) {
      return new Response("Page not found", { status: 404 });
    }

    // Increment view count
    await supabase
      .from("shared_pages")
      .update({ view_count: (page.view_count || 0) + 1 })
      .eq("id", page.id);

    const content = page.content as any;
    const html = content?.html;

    if (!html) {
      return new Response("Page content not available", { status: 404 });
    }

    // Inject OG meta tags into the HTML
    const ogTags = `
    <meta property="og:title" content="${page.title || 'Glass AI'}" />
    <meta property="og:description" content="Created with Glass AI — Your AI Agent" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://innov8.healthcare/s/${slug}" />
    <meta name="twitter:card" content="summary_large_image" />
    `;

    const finalHtml = html.replace("</head>", `${ogTags}</head>`);

    return new Response(finalHtml, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
