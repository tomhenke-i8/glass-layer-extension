import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Bot user-agent patterns for social crawlers
const BOT_UA = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegram|discordbot|slackbot|embedly|showyoubot|outbrain|pinterest|applebot/i;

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
    const ua = req.headers.get("user-agent") || "";
    const isBot = BOT_UA.test(ua);

    // Escape HTML entities for safe attribute insertion
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const title = esc(page.title || "Glass AI Creation");
    const description = esc("Created with Glass AI — build yours in 60 seconds");
    const pageUrl = `https://innov8.healthcare/s/${slug}`;

    // For bots: return a lightweight HTML with OG tags
    if (isBot || !html) {
      const botHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${pageUrl}" />
  <meta property="og:image" content="https://innov8.healthcare/og-image.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:site_name" content="Glass AI" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="https://innov8.healthcare/og-image.png" />
</head>
<body>
  <h1>${title}</h1>
  <p>${description}</p>
  <a href="${pageUrl}">View this page</a>
</body>
</html>`;

      return new Response(botHtml, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    // For real users: inject OG tags into the generated HTML
    const ogTags = `
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:image" content="https://innov8.healthcare/og-image.png" />
    <meta property="og:site_name" content="Glass AI" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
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
