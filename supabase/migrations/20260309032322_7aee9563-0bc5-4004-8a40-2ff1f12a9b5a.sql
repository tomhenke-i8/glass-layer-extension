
-- Fix ALL RESTRICTIVE policies to PERMISSIVE across all tables
-- This is critical: RESTRICTIVE policies AND together, blocking users

-- behavioral_memory
DROP POLICY IF EXISTS "Service role can manage memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can delete their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can insert their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can update their own memory" ON public.behavioral_memory;
DROP POLICY IF EXISTS "Users can view their own memory" ON public.behavioral_memory;

CREATE POLICY "Users can view their own memory" ON public.behavioral_memory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own memory" ON public.behavioral_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own memory" ON public.behavioral_memory FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memory" ON public.behavioral_memory FOR DELETE USING (auth.uid() = user_id);

-- browser_task_profiles
DROP POLICY IF EXISTS "Users can delete their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can insert their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can update their own profiles" ON public.browser_task_profiles;
DROP POLICY IF EXISTS "Users can view their own profiles" ON public.browser_task_profiles;

CREATE POLICY "Users can view their own profiles" ON public.browser_task_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profiles" ON public.browser_task_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profiles" ON public.browser_task_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own profiles" ON public.browser_task_profiles FOR DELETE USING (auth.uid() = user_id);

-- coaching_sessions
DROP POLICY IF EXISTS "Service role can insert sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can delete their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can insert their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can update their own sessions" ON public.coaching_sessions;
DROP POLICY IF EXISTS "Users can view their own sessions" ON public.coaching_sessions;

CREATE POLICY "Users can view their own sessions" ON public.coaching_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own sessions" ON public.coaching_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own sessions" ON public.coaching_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own sessions" ON public.coaching_sessions FOR DELETE USING (auth.uid() = user_id);

-- daily_reports
DROP POLICY IF EXISTS "Service role can insert reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can delete their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can insert their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can update their own reports" ON public.daily_reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.daily_reports;

CREATE POLICY "Users can view their own reports" ON public.daily_reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own reports" ON public.daily_reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own reports" ON public.daily_reports FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own reports" ON public.daily_reports FOR DELETE USING (auth.uid() = user_id);

-- entities
DROP POLICY IF EXISTS "Service role can manage entities" ON public.entities;
DROP POLICY IF EXISTS "Users can delete their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can insert their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can update their own entities" ON public.entities;
DROP POLICY IF EXISTS "Users can view their own entities" ON public.entities;

CREATE POLICY "Users can view their own entities" ON public.entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own entities" ON public.entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own entities" ON public.entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own entities" ON public.entities FOR DELETE USING (auth.uid() = user_id);

-- entity_relationships
DROP POLICY IF EXISTS "Service role can manage relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can delete their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can insert their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can update their own relationships" ON public.entity_relationships;
DROP POLICY IF EXISTS "Users can view their own relationships" ON public.entity_relationships;

CREATE POLICY "Users can view their own relationships" ON public.entity_relationships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own relationships" ON public.entity_relationships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own relationships" ON public.entity_relationships FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own relationships" ON public.entity_relationships FOR DELETE USING (auth.uid() = user_id);

-- memory_entities
DROP POLICY IF EXISTS "Service role can manage memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can delete their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can insert their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can update their own memory_entities" ON public.memory_entities;
DROP POLICY IF EXISTS "Users can view their own memory_entities" ON public.memory_entities;

CREATE POLICY "Users can view their own memory_entities" ON public.memory_entities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own memory_entities" ON public.memory_entities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own memory_entities" ON public.memory_entities FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own memory_entities" ON public.memory_entities FOR DELETE USING (auth.uid() = user_id);

-- memory_summaries
DROP POLICY IF EXISTS "Service role can manage summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can delete their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can insert their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can update their own summaries" ON public.memory_summaries;
DROP POLICY IF EXISTS "Users can view their own summaries" ON public.memory_summaries;

CREATE POLICY "Users can view their own summaries" ON public.memory_summaries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own summaries" ON public.memory_summaries FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own summaries" ON public.memory_summaries FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own summaries" ON public.memory_summaries FOR DELETE USING (auth.uid() = user_id);

-- profiles
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own profile" ON public.profiles FOR DELETE USING (auth.uid() = user_id);

-- report_configs
DROP POLICY IF EXISTS "Users can delete their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can insert their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can update their own report configs" ON public.report_configs;
DROP POLICY IF EXISTS "Users can view their own report configs" ON public.report_configs;

CREATE POLICY "Users can view their own report configs" ON public.report_configs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own report configs" ON public.report_configs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own report configs" ON public.report_configs FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own report configs" ON public.report_configs FOR DELETE USING (auth.uid() = user_id);

-- shared_memory
DROP POLICY IF EXISTS "Service role can manage shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can delete their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can insert their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can update their own shared memory" ON public.shared_memory;
DROP POLICY IF EXISTS "Users can view their own shared memory" ON public.shared_memory;

CREATE POLICY "Users can view their own shared memory" ON public.shared_memory FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own shared memory" ON public.shared_memory FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own shared memory" ON public.shared_memory FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own shared memory" ON public.shared_memory FOR DELETE USING (auth.uid() = user_id);

-- user_preferences
DROP POLICY IF EXISTS "Users can insert their own preferences" ON public.user_preferences;
DROP POLICY IF EXISTS "Users can update their own preferences" ON public.user_preferences;
DROP POLICY IF EXISTS "Users can view their own preferences" ON public.user_preferences;

CREATE POLICY "Users can view their own preferences" ON public.user_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own preferences" ON public.user_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own preferences" ON public.user_preferences FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own preferences" ON public.user_preferences FOR DELETE USING (auth.uid() = user_id);

-- task_templates (read-only for users, keep restrictive for service role)
DROP POLICY IF EXISTS "Authenticated users can read active templates" ON public.task_templates;
CREATE POLICY "Authenticated users can read active templates" ON public.task_templates FOR SELECT TO authenticated USING (is_active = true);

-- tour_definitions
DROP POLICY IF EXISTS "Anyone can read active tours" ON public.tour_definitions;
DROP POLICY IF EXISTS "Service role can manage tours" ON public.tour_definitions;
CREATE POLICY "Anyone can read active tours" ON public.tour_definitions FOR SELECT USING (is_active = true);

-- widget_analytics
DROP POLICY IF EXISTS "Anyone can insert widget analytics" ON public.widget_analytics;
DROP POLICY IF EXISTS "Service role can read widget analytics" ON public.widget_analytics;
CREATE POLICY "Anyone can insert widget analytics" ON public.widget_analytics FOR INSERT WITH CHECK (true);
