
CREATE TABLE public.browser_task_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  trigger_type TEXT NOT NULL DEFAULT 'domain',
  domain_patterns TEXT[] NOT NULL DEFAULT '{}',
  content_patterns TEXT[] DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 5,
  profile_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  page_type_filters TEXT[] DEFAULT '{}',
  min_dwell_seconds INTEGER DEFAULT 5,
  topic_cluster TEXT DEFAULT 'general',
  definition_of_done JSONB DEFAULT '[]'::jsonb,
  last_triggered_at TIMESTAMPTZ,
  trigger_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.browser_task_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profiles"
  ON public.browser_task_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profiles"
  ON public.browser_task_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profiles"
  ON public.browser_task_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own profiles"
  ON public.browser_task_profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_browser_task_profiles_updated_at
  BEFORE UPDATE ON public.browser_task_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
