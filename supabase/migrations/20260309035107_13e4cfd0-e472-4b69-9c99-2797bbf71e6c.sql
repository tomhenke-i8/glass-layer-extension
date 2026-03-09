
-- Fix ALL RLS policies: drop RESTRICTIVE, recreate as PERMISSIVE
-- Tables: behavioral_memory, browser_task_profiles, coaching_sessions, daily_reports,
--         entities, entity_relationships, memory_entities, memory_summaries,
--         profiles, report_configs, shared_memory, user_preferences

DO $$
DECLARE
  t text;
  p record;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'behavioral_memory','browser_task_profiles','coaching_sessions','daily_reports',
    'entities','entity_relationships','memory_entities','memory_summaries',
    'profiles','report_configs','shared_memory','user_preferences'
  ])
  LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', p.policyname, t);
    END LOOP;
  END LOOP;
END$$;

-- behavioral_memory
CREATE POLICY "select_own" ON public.behavioral_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.behavioral_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.behavioral_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.behavioral_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- browser_task_profiles
CREATE POLICY "select_own" ON public.browser_task_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.browser_task_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.browser_task_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.browser_task_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- coaching_sessions
CREATE POLICY "select_own" ON public.coaching_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.coaching_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.coaching_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.coaching_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- daily_reports
CREATE POLICY "select_own" ON public.daily_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.daily_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.daily_reports FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.daily_reports FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- entities
CREATE POLICY "select_own" ON public.entities FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.entities FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- entity_relationships
CREATE POLICY "select_own" ON public.entity_relationships FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.entity_relationships FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.entity_relationships FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.entity_relationships FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- memory_entities
CREATE POLICY "select_own" ON public.memory_entities FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.memory_entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.memory_entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.memory_entities FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- memory_summaries
CREATE POLICY "select_own" ON public.memory_summaries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.memory_summaries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.memory_summaries FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.memory_summaries FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- profiles
CREATE POLICY "select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- report_configs
CREATE POLICY "select_own" ON public.report_configs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.report_configs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.report_configs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.report_configs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- shared_memory
CREATE POLICY "select_own" ON public.shared_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.shared_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.shared_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.shared_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- user_preferences
CREATE POLICY "select_own" ON public.user_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.user_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.user_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.user_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Also fix task_templates and tour_definitions read policies
DROP POLICY IF EXISTS "Authenticated users can read active templates" ON public.task_templates;
CREATE POLICY "read_active" ON public.task_templates FOR SELECT TO authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Anyone can read active tours" ON public.tour_definitions;
CREATE POLICY "read_active" ON public.tour_definitions FOR SELECT USING (is_active = true);

-- Fix widget_analytics insert
DROP POLICY IF EXISTS "Anyone can insert widget analytics" ON public.widget_analytics;
CREATE POLICY "insert_any" ON public.widget_analytics FOR INSERT WITH CHECK (true);
