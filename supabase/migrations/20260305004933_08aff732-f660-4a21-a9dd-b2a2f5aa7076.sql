
-- User preferences table for onboarding and configuration
CREATE TABLE public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  monitoring_mode text NOT NULL DEFAULT 'on_demand',
  report_schedule text NOT NULL DEFAULT 'daily',
  report_time text NOT NULL DEFAULT '18:00',
  report_dimensions jsonb NOT NULL DEFAULT '["sessions","completions","patterns","tools","automations"]'::jsonb,
  consent_tier text NOT NULL DEFAULT 'companion',
  privacy_mode text NOT NULL DEFAULT 'encrypted',
  hipaa_mode boolean NOT NULL DEFAULT false,
  pii_masking boolean NOT NULL DEFAULT true,
  excluded_domains text[] NOT NULL DEFAULT '{}'::text[],
  onboarding_completed boolean NOT NULL DEFAULT false,
  onboarding_completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences" ON public.user_preferences
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences" ON public.user_preferences
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" ON public.user_preferences
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- Auto-update updated_at
CREATE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
