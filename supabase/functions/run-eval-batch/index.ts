const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const adminClient = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    // Authenticate caller and verify admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { data: isAdmin } = await adminClient.rpc('has_role', { _user_id: userData.user.id, _role: 'admin' });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: 'Admin role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => ({}));
    const scenarioIds: string[] | undefined = body.scenario_ids;
    const notes: string | undefined = body.notes;

    // Load active scenarios
    let q = adminClient.from('eval_scenarios').select('id').eq('is_active', true);
    if (scenarioIds && scenarioIds.length) q = q.in('id', scenarioIds);
    const { data: scenarios, error: scenErr } = await q;
    if (scenErr) throw scenErr;
    if (!scenarios || scenarios.length === 0) {
      return new Response(JSON.stringify({ error: 'No active scenarios to run' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Create batch
    const { data: batch, error: batchErr } = await adminClient
      .from('eval_batches')
      .insert({
        triggered_by: userData.user.id,
        status: 'running',
        notes: notes || null,
        total_scenarios: scenarios.length,
        model_under_test: 'google/gemini-3-flash-preview',
      })
      .select()
      .single();
    if (batchErr || !batch) throw new Error(`Failed to create batch: ${batchErr?.message}`);

    // Fan out: kick off all run-eval calls in parallel (don't await)
    // Use waitUntil-style background processing
    const runPromises = scenarios.map((s) =>
      fetch(`${SUPABASE_URL}/functions/v1/run-eval`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SERVICE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ batch_id: batch.id, scenario_id: s.id }),
      }).catch((e) => console.error('run-eval invoke error:', e)),
    );

    // Background: when all runs complete, aggregate batch totals
    const finalize = async () => {
      await Promise.allSettled(runPromises);
      const { data: runs } = await adminClient
        .from('eval_runs')
        .select('verdict, latency_ms, cost_cents')
        .eq('batch_id', batch.id);
      if (!runs) return;
      const pass = runs.filter((r) => r.verdict === 'pass').length;
      const partial = runs.filter((r) => r.verdict === 'partial').length;
      const fail = runs.filter((r) => r.verdict === 'fail').length;
      const totalLatency = runs.reduce((s, r) => s + (r.latency_ms || 0), 0);
      const totalCost = runs.reduce((s, r) => s + (r.cost_cents || 0), 0);
      const passRate = runs.length ? (pass / runs.length) * 100 : 0;
      await adminClient
        .from('eval_batches')
        .update({
          status: 'completed',
          pass_count: pass,
          partial_count: partial,
          fail_count: fail,
          pass_rate: Number(passRate.toFixed(2)),
          total_latency_ms: totalLatency,
          total_cost_cents: totalCost,
          completed_at: new Date().toISOString(),
        })
        .eq('id', batch.id);
    };
    // @ts-expect-error EdgeRuntime is available in Deno Deploy
    if (typeof EdgeRuntime !== 'undefined') {
      // @ts-expect-error
      EdgeRuntime.waitUntil(finalize());
    } else {
      finalize();
    }

    return new Response(JSON.stringify({ batch_id: batch.id, total: scenarios.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('run-eval-batch error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
