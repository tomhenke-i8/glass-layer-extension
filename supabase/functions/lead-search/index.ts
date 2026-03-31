import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const INSTANTLY_API_KEY = Deno.env.get("INSTANTLY_API_KEY");
    if (!INSTANTLY_API_KEY) {
      return new Response(JSON.stringify({ error: "INSTANTLY_API_KEY not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    switch (action) {
      case "search": {
        // Search leads via Instantly Lead Finder
        const { job_title, location, company_industry, company_size, limit = 50 } = body;

        const searchParams: Record<string, any> = {
          api_key: INSTANTLY_API_KEY,
          limit: Math.min(limit, 100),
        };

        // Build filters
        const filters: any[] = [];
        if (job_title) {
          filters.push({ filter_type: "job_title", filter_value: job_title });
        }
        if (location) {
          filters.push({ filter_type: "location", filter_value: location });
        }
        if (company_industry) {
          filters.push({ filter_type: "industry", filter_value: company_industry });
        }
        if (company_size) {
          filters.push({ filter_type: "company_size", filter_value: company_size });
        }

        // Instantly Lead Finder API - search endpoint
        const searchResponse = await fetch("https://api.instantly.ai/api/v2/lead-finder/search/people", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${INSTANTLY_API_KEY}`,
          },
          body: JSON.stringify({
            limit: searchParams.limit,
            job_titles: job_title ? [job_title] : undefined,
            locations: location ? [location] : undefined,
            industries: company_industry ? [company_industry] : undefined,
            company_sizes: company_size ? [company_size] : undefined,
          }),
        });

        if (!searchResponse.ok) {
          const errorText = await searchResponse.text();
          console.error("Instantly search failed:", searchResponse.status, errorText);
          return new Response(JSON.stringify({ 
            error: `Lead search failed [${searchResponse.status}]`, 
            details: errorText 
          }), {
            status: searchResponse.status, 
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const searchData = await searchResponse.json();
        const leads = (searchData.data || searchData.results || searchData || []).map((lead: any) => ({
          first_name: lead.first_name || "",
          last_name: lead.last_name || "",
          email: lead.email || lead.work_email || "",
          title: lead.title || lead.job_title || "",
          company_name: lead.company_name || lead.company || "",
          location: lead.location || lead.city || "",
          instantly_lead_id: lead.id || null,
        }));

        return new Response(JSON.stringify({ 
          leads, 
          count: leads.length,
          source: "instantly" 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "add_to_campaign": {
        // Add searched leads to a campaign
        const { campaign_id, leads } = body;

        if (!campaign_id || !leads?.length) {
          return new Response(JSON.stringify({ error: "campaign_id and leads required" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const contactRows = leads.map((lead: any) => ({
          campaign_id,
          user_id: userId,
          email: lead.email,
          first_name: lead.first_name || null,
          last_name: lead.last_name || null,
          title: lead.title || null,
          company_name: lead.company_name || null,
          location: lead.location || null,
          lead_status: "unlocked",
          instantly_lead_id: lead.instantly_lead_id || null,
          status: "pending",
        }));

        const { data: inserted, error: insertError } = await supabase
          .from("campaign_contacts")
          .insert(contactRows)
          .select("id");

        if (insertError) {
          console.error("Insert contacts error:", insertError);
          return new Response(JSON.stringify({ error: insertError.message }), {
            status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Update campaign total_leads count
        await supabase
          .from("email_campaigns")
          .update({ total_leads: (inserted?.length || 0) } as any)
          .eq("id", campaign_id);

        return new Response(JSON.stringify({ 
          success: true, 
          added: inserted?.length || 0 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "create_campaign": {
        // Create a new campaign with AI-generated sequence
        const { name, leads, sequence_steps, autonomy_mode = "guardian", lead_source = "instantly" } = body;

        // Create the campaign
        const { data: campaign, error: campaignError } = await supabase
          .from("email_campaigns")
          .insert({
            user_id: userId,
            name: name || "Untitled Campaign",
            status: "draft",
            steps: sequence_steps || [],
            autonomy_mode,
            lead_source,
            campaign_type: "outbound",
            total_leads: leads?.length || 0,
          } as any)
          .select()
          .single();

        if (campaignError) {
          return new Response(JSON.stringify({ error: campaignError.message }), {
            status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Add leads if provided
        if (leads?.length && campaign) {
          const contactRows = leads.map((lead: any) => ({
            campaign_id: campaign.id,
            user_id: userId,
            email: lead.email,
            first_name: lead.first_name || null,
            last_name: lead.last_name || null,
            title: lead.title || null,
            company_name: lead.company_name || null,
            location: lead.location || null,
            lead_status: "unlocked",
            instantly_lead_id: lead.instantly_lead_id || null,
            status: "pending",
          }));

          await supabase.from("campaign_contacts").insert(contactRows);
        }

        return new Response(JSON.stringify({ 
          success: true, 
          campaign 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Invalid action. Use: search, add_to_campaign, create_campaign" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (e) {
    console.error("lead-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
