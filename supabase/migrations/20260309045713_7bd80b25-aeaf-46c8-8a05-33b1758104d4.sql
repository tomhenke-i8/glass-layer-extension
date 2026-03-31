
-- ============================================================
-- 1. Convert ALL user-owned table RLS policies to PERMISSIVE
-- ============================================================

-- behavioral_memory
DROP POLICY IF EXISTS select_own ON public.behavioral_memory;
DROP POLICY IF EXISTS insert_own ON public.behavioral_memory;
DROP POLICY IF EXISTS update_own ON public.behavioral_memory;
DROP POLICY IF EXISTS delete_own ON public.behavioral_memory;
CREATE POLICY select_own ON public.behavioral_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.behavioral_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.behavioral_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.behavioral_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- browser_task_profiles
DROP POLICY IF EXISTS select_own ON public.browser_task_profiles;
DROP POLICY IF EXISTS insert_own ON public.browser_task_profiles;
DROP POLICY IF EXISTS update_own ON public.browser_task_profiles;
DROP POLICY IF EXISTS delete_own ON public.browser_task_profiles;
CREATE POLICY select_own ON public.browser_task_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.browser_task_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.browser_task_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.browser_task_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- coaching_sessions
DROP POLICY IF EXISTS select_own ON public.coaching_sessions;
DROP POLICY IF EXISTS insert_own ON public.coaching_sessions;
DROP POLICY IF EXISTS update_own ON public.coaching_sessions;
DROP POLICY IF EXISTS delete_own ON public.coaching_sessions;
CREATE POLICY select_own ON public.coaching_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.coaching_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.coaching_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.coaching_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- daily_reports
DROP POLICY IF EXISTS select_own ON public.daily_reports;
DROP POLICY IF EXISTS insert_own ON public.daily_reports;
DROP POLICY IF EXISTS update_own ON public.daily_reports;
DROP POLICY IF EXISTS delete_own ON public.daily_reports;
CREATE POLICY select_own ON public.daily_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.daily_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.daily_reports FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.daily_reports FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- entities
DROP POLICY IF EXISTS select_own ON public.entities;
DROP POLICY IF EXISTS insert_own ON public.entities;
DROP POLICY IF EXISTS update_own ON public.entities;
DROP POLICY IF EXISTS delete_own ON public.entities;
CREATE POLICY select_own ON public.entities FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.entities FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- entity_relationships
DROP POLICY IF EXISTS select_own ON public.entity_relationships;
DROP POLICY IF EXISTS insert_own ON public.entity_relationships;
DROP POLICY IF EXISTS update_own ON public.entity_relationships;
DROP POLICY IF EXISTS delete_own ON public.entity_relationships;
CREATE POLICY select_own ON public.entity_relationships FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.entity_relationships FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.entity_relationships FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.entity_relationships FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- memory_entities
DROP POLICY IF EXISTS select_own ON public.memory_entities;
DROP POLICY IF EXISTS insert_own ON public.memory_entities;
DROP POLICY IF EXISTS update_own ON public.memory_entities;
DROP POLICY IF EXISTS delete_own ON public.memory_entities;
CREATE POLICY select_own ON public.memory_entities FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.memory_entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.memory_entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.memory_entities FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- memory_summaries
DROP POLICY IF EXISTS select_own ON public.memory_summaries;
DROP POLICY IF EXISTS insert_own ON public.memory_summaries;
DROP POLICY IF EXISTS update_own ON public.memory_summaries;
DROP POLICY IF EXISTS delete_own ON public.memory_summaries;
CREATE POLICY select_own ON public.memory_summaries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.memory_summaries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.memory_summaries FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.memory_summaries FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- profiles
DROP POLICY IF EXISTS select_own ON public.profiles;
DROP POLICY IF EXISTS insert_own ON public.profiles;
DROP POLICY IF EXISTS update_own ON public.profiles;
DROP POLICY IF EXISTS delete_own ON public.profiles;
CREATE POLICY select_own ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- report_configs
DROP POLICY IF EXISTS select_own ON public.report_configs;
DROP POLICY IF EXISTS insert_own ON public.report_configs;
DROP POLICY IF EXISTS update_own ON public.report_configs;
DROP POLICY IF EXISTS delete_own ON public.report_configs;
CREATE POLICY select_own ON public.report_configs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.report_configs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.report_configs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.report_configs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- shared_memory
DROP POLICY IF EXISTS select_own ON public.shared_memory;
DROP POLICY IF EXISTS insert_own ON public.shared_memory;
DROP POLICY IF EXISTS update_own ON public.shared_memory;
DROP POLICY IF EXISTS delete_own ON public.shared_memory;
CREATE POLICY select_own ON public.shared_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.shared_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.shared_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.shared_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- user_preferences
DROP POLICY IF EXISTS select_own ON public.user_preferences;
DROP POLICY IF EXISTS insert_own ON public.user_preferences;
DROP POLICY IF EXISTS update_own ON public.user_preferences;
DROP POLICY IF EXISTS delete_own ON public.user_preferences;
CREATE POLICY select_own ON public.user_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY insert_own ON public.user_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY update_own ON public.user_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY delete_own ON public.user_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 2. Recreate missing triggers
-- ============================================================

-- Auto-create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- updated_at triggers
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_report_configs_updated_at ON public.report_configs;
CREATE TRIGGER update_report_configs_updated_at
  BEFORE UPDATE ON public.report_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_browser_task_profiles_updated_at ON public.browser_task_profiles;
CREATE TRIGGER update_browser_task_profiles_updated_at
  BEFORE UPDATE ON public.browser_task_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
