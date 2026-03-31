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
    const { url, project_slug, tour_key, title, description } = await req.json();

    if (!url || !project_slug) {
      return new Response(
        JSON.stringify({ error: "url and project_slug are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 1: Scrape the page with Firecrawl
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlKey) {
      return new Response(
        JSON.stringify({ error: "FIRECRAWL_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Scraping URL:", url);
    const scrapeRes = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${firecrawlKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown", "html", "links"],
        onlyMainContent: false,
      }),
    });

    const scrapeData = await scrapeRes.json();
    if (!scrapeRes.ok) {
      console.error("Firecrawl error:", scrapeData);
      return new Response(
        JSON.stringify({ error: "Failed to scrape page", details: scrapeData }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pageMarkdown = scrapeData.data?.markdown || scrapeData.markdown || "";
    const pageHtml = scrapeData.data?.html || scrapeData.html || "";
    const pageTitle = scrapeData.data?.metadata?.title || scrapeData.metadata?.title || title || "Guided Tour";

    // Step 2: Use AI to generate tour steps from the page content
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) {
      return new Response(
        JSON.stringify({ error: "LOVABLE_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `You are a UX expert that creates guided tours for websites. Given a page's content, generate a structured guided tour that walks a new user through the key features and interactions on the page.

Rules:
- Generate 3-8 steps depending on page complexity
- Each step needs a CSS selector targeting a real element on the page
- Use common selectors like nav, header, main, footer, [data-*], .class, #id, button, a, form, input
- Steps should flow logically from top to bottom or by importance
- Write friendly, concise copy (title: 3-6 words, body: 1-2 sentences)
- If you can't find a good selector, use null and it will show as a centered modal`;

    const userPrompt = `Generate a guided tour for this webpage.

Page title: ${pageTitle}
Page URL: ${url}

HTML structure (first 4000 chars):
${pageHtml.slice(0, 4000)}

Page content summary:
${pageMarkdown.slice(0, 3000)}

Return the tour steps.`;

    console.log("Generating tour steps with AI...");
    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "create_tour",
              description: "Create a guided tour with structured steps",
              parameters: {
                type: "object",
                properties: {
                  title: { type: "string", description: "Tour title" },
                  description: { type: "string", description: "Brief tour description" },
                  steps: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        selector: { type: "string", description: "CSS selector for the target element, or null for centered modal" },
                        title: { type: "string", description: "Step title (3-6 words)" },
                        body: { type: "string", description: "Step description (1-2 sentences)" },
                      },
                      required: ["title", "body"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["title", "description", "steps"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "create_tour" } },
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error("AI error:", aiRes.status, errText);
      if (aiRes.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, try again shortly" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiRes.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiRes.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      console.error("No tool call in AI response:", JSON.stringify(aiData));
      return new Response(JSON.stringify({ error: "AI did not return structured tour" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tourData = JSON.parse(toolCall.function.arguments);
    console.log(`Generated ${tourData.steps.length} tour steps`);

    // Step 3: Save to tour_definitions
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const finalTourKey = tour_key || "default";
    const { data: inserted, error: dbError } = await supabase
      .from("tour_definitions")
      .upsert(
        {
          project_slug,
          tour_key: finalTourKey,
          title: title || tourData.title,
          description: description || tourData.description,
          steps: tourData.steps,
          trigger_type: "button",
          is_active: true,
          branding: {},
        },
        { onConflict: "project_slug,tour_key" }
      )
      .select()
      .single();

    if (dbError) {
      console.error("DB error:", dbError);
      // If upsert fails due to no unique constraint, try insert
      const { data: insertedAlt, error: dbError2 } = await supabase
        .from("tour_definitions")
        .insert({
          project_slug,
          tour_key: finalTourKey,
          title: title || tourData.title,
          description: description || tourData.description,
          steps: tourData.steps,
          trigger_type: "button",
          is_active: true,
          branding: {},
        })
        .select()
        .single();

      if (dbError2) {
        return new Response(JSON.stringify({ error: "Failed to save tour", details: dbError2.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true, tour: insertedAlt }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, tour: inserted }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("generate-tour error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
