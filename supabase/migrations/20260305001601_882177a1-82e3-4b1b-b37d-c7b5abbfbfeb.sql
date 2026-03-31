-- Fix 1: Missing UPDATE policy on daily_reports
CREATE POLICY "Users can update their own reports"
ON public.daily_reports FOR UPDATE
USING (auth.uid() = user_id);

-- Fix 2: Missing DELETE policy on daily_reports
CREATE POLICY "Users can delete their own reports"
ON public.daily_reports FOR DELETE
USING (auth.uid() = user_id);

-- Fix 3: Missing UPDATE policy on shared_memory
CREATE POLICY "Users can update their own shared memory"
ON public.shared_memory FOR UPDATE
USING (auth.uid() = user_id);

-- Fix 4: Missing DELETE policy on profiles
CREATE POLICY "Users can delete their own profile"
ON public.profiles FOR DELETE
USING (auth.uid() = user_id);

-- Create report_configs table for Report Configuration UI
CREATE TABLE public.report_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  schedule text NOT NULL DEFAULT 'daily',
  dimensions jsonb NOT NULL DEFAULT '[]'::jsonb,
  format_preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  last_generated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.report_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own report configs"
ON public.report_configs FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own report configs"
ON public.report_configs FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own report configs"
ON public.report_configs FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own report configs"
ON public.report_configs FOR DELETE
USING (auth.uid() = user_id);

-- Add embedding support column to behavioral_memory for semantic search
ALTER TABLE public.behavioral_memory ADD COLUMN IF NOT EXISTS embedding_text text;

-- Add trigger for updated_at on report_configs
CREATE TRIGGER update_report_configs_updated_at
  BEFORE UPDATE ON public.report_configs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();