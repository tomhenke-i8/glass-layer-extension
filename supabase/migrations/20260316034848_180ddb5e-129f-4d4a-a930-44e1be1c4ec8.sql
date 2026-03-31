-- 1. FIX CRITICAL: task_audit_results - scope to owning user via agent_runs
DROP POLICY IF EXISTS "select_own_audits" ON public.task_audit_results;
DROP POLICY IF EXISTS "insert_service" ON public.task_audit_results;
DROP POLICY IF EXISTS "update_service" ON public.task_audit_results;

CREATE POLICY "select_own_audits" ON public.task_audit_results
  FOR SELECT TO authenticated
  USING (run_id IN (SELECT id FROM public.agent_runs WHERE user_id = auth.uid()));

CREATE POLICY "insert_service" ON public.task_audit_results
  FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "update_service" ON public.task_audit_results
  FOR UPDATE TO service_role
  USING (true);

-- 2. FIX: popular_queries - restrict to service_role
DROP POLICY IF EXISTS "Authenticated users can insert queries" ON public.popular_queries;
DROP POLICY IF EXISTS "service_role_insert_queries" ON public.popular_queries;
DROP POLICY IF EXISTS "service_role_update_queries" ON public.popular_queries;

CREATE POLICY "service_role_insert_queries" ON public.popular_queries
  FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "service_role_update_queries" ON public.popular_queries
  FOR UPDATE TO service_role
  USING (true) WITH CHECK (true);

-- 3. FIX: widget_analytics - rename policy
DROP POLICY IF EXISTS "insert_any" ON public.widget_analytics;

CREATE POLICY "insert_analytics" ON public.widget_analytics
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);