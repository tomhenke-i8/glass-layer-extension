-- Fix all RLS policies to be PERMISSIVE (final fix)
-- Drop existing RESTRICTIVE policies and recreate as PERMISSIVE

DO $$ 
DECLARE
  tbl text;
  tables_to_fix text[] := ARRAY['behavioral_memory', 'browser_task_profiles', 'coaching_sessions', 
    'daily_reports', 'entities', 'entity_relationships', 'memory_entities', 
    'memory_summaries', 'profiles', 'report_configs', 'shared_memory', 'user_preferences'];
  policy_names text[] := ARRAY['select_own', 'insert_own', 'update_own', 'delete_own'];
  pname text;
BEGIN
  FOREACH tbl IN ARRAY tables_to_fix
  LOOP
    FOREACH pname IN ARRAY policy_names
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pname, tbl);
    END LOOP;
  END LOOP;
END $$;

-- Recreate policies as PERMISSIVE for all user-owned tables
CREATE POLICY select_own ON public.behavioral_memory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.behavioral_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.behavioral_memory FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.behavioral_memory FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.browser_task_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.browser_task_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.browser_task_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.browser_task_profiles FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.coaching_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.coaching_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.coaching_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.coaching_sessions FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.daily_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.daily_reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.daily_reports FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.daily_reports FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.entities FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.entity_relationships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.entity_relationships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.entity_relationships FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.entity_relationships FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.memory_entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.memory_entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.memory_entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.memory_entities FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.memory_summaries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.memory_summaries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.memory_summaries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.memory_summaries FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.profiles FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.report_configs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.report_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.report_configs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.report_configs FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.shared_memory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.shared_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.shared_memory FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.shared_memory FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY select_own ON public.user_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.user_preferences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.user_preferences FOR DELETE USING (auth.uid() = user_id);