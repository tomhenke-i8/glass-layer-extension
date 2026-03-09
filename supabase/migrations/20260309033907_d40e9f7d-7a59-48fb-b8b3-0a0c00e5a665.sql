
-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE

-- behavioral_memory
DROP POLICY IF EXISTS "Users can delete their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can insert their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can update their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can view their own memory" ON public.behavioral_memory;
CREATE POLICY "Users can delete own memory" ON public.behavioral_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own memory" ON public.behavioral_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own memory" ON public.behavioral_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own memory" ON public.behavioral_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- browser_task_profiles
DROP POLICY IF EXISTS "Users can delete their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can insert their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can update their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can view their own profiles" ON public.browser_task_profiles;
CREATE POLICY "Users can delete own task profiles" ON public.browser_task_profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own task profiles" ON public.browser_task_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own task profiles" ON public.browser_task_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own task profiles" ON public.browser_task_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- coaching_sessions
DROP POLICY IF EXISTS "Users can delete their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can insert their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.coaching_sessions;
CREATE POLICY "Users can delete own sessions" ON public.coaching_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON public.coaching_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON public.coaching_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own sessions" ON public.coaching_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- daily_reports
DROP POLICY IF EXISTS "Users can delete their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can insert their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can update their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.daily_reports;
CREATE POLICY "Users can delete own reports" ON public.daily_reports FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reports" ON public.daily_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reports" ON public.daily_reports FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own reports" ON public.daily_reports FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- entities
DROP POLICY IF EXISTS "Users can delete their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can insert their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can update their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can view their own entities" ON public.entities;
CREATE POLICY "Users can delete own entities" ON public.entities FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own entities" ON public.entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own entities" ON public.entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own entities" ON public.entities FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- entity_relationships
DROP POLICY IF EXISTS "Users can delete their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can insert their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can update their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can view their own relationships" ON public.entity_relationships;
CREATE POLICY "Users can delete own relationships" ON public.entity_relationships FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own relationships" ON public.entity_relationships FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own relationships" ON public.entity_relationships FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own relationships" ON public.entity_relationships FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- memory_entities
DROP POLICY IF EXISTS "Users can delete their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can insert their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can update their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can view their own memory_entities" ON public.memory_entities;
CREATE POLICY "Users can delete own memory_entities" ON public.memory_entities FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own memory_entities" ON public.memory_entities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own memory_entities" ON public.memory_entities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own memory_entities" ON public.memory_entities FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- memory_summaries
DROP POLICY IF EXISTS "Users can delete their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can insert their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can update their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can view their own summaries" ON public.memory_summaries;
CREATE POLICY "Users can delete own summaries" ON public.memory_summaries FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own summaries" ON public.memory_summaries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own summaries" ON public.memory_summaries FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own summaries" ON public.memory_summaries FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- profiles
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- report_configs
DROP POLICY IF EXISTS "Users can delete their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can insert their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can update their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can view their own report configs" ON public.report_configs;
CREATE POLICY "Users can delete own report configs" ON public.report_configs FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own report configs" ON public.report_configs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own report configs" ON public.report_configs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own report configs" ON public.report_configs FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- shared_memory
DROP POLICY IF EXISTS "Users can delete their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can insert their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can update their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can view their own shared memory" ON public.shared_memory;
CREATE POLICY "Users can delete own shared memory" ON public.shared_memory FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own shared memory" ON public.shared_memory FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own shared memory" ON public.shared_memory FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own shared memory" ON public.shared_memory FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- user_preferences
DROP POLICY IF EXISTS "Users can delete their own preferences" ON public.user_preferences;
DROP POLICY IF EXISTS "Users can insert their own preferences" ON public.user_preferences;
DROP POLICY IF EXISTS "Users can update their own preferences" ON public.user_preferences;
DROP POLICY IF EXISTS "Users can view their own preferences" ON public.user_preferences;
CREATE POLICY "Users can delete own preferences" ON public.user_preferences FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own preferences" ON public.user_preferences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own preferences" ON public.user_preferences FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own preferences" ON public.user_preferences FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- task_templates (read-only, keep restrictive is fine but convert for consistency)
DROP POLICY IF EXISTS "Authenticated users can read active templates" ON public.task_templates;
CREATE POLICY "Authenticated users can read active templates" ON public.task_templates FOR SELECT TO authenticated USING (is_active = true);

-- tour_definitions (public read)
DROP POLICY IF EXISTS "Anyone can read active tours" ON public.tour_definitions;
CREATE POLICY "Anyone can read active tours" ON public.tour_definitions FOR SELECT USING (is_active = true);

-- widget_analytics (public insert)
DROP POLICY IF EXISTS "Anyone can insert widget analytics" ON public.widget_analytics;
CREATE POLICY "Anyone can insert widget analytics" ON public.widget_analytics FOR INSERT WITH CHECK (true);
