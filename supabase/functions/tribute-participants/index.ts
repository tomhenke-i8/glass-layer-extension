// Federated read API for satellite apps (Greatest Gift)
// Returns tribute participants filtered by tribute_slug
// No auth required — public read for the satellite admin view

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const tributeSlug = url.searchParams.get('slug');

    if (!tributeSlug) {
      return new Response(
        JSON.stringify({ error: 'slug parameter is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data, error } = await supabase
      .from('tribute_participants')
      .select('id, name, email, phone, tribute_slug, created_at')
      .eq('tribute_slug', tributeSlug)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return new Response(
      JSON.stringify({
        slug: tributeSlug,
        count: data?.length || 0,
        participants: data || [],
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('tribute-participants error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
