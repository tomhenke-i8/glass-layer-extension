
-- Agent credential vault: stores OAuth tokens for external services
CREATE TABLE public.agent_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_name text NOT NULL, -- e.g. 'twitter', 'linkedin', 'gmail'
  service_label text, -- user-friendly label e.g. '@tomsmith'
  access_token text NOT NULL, -- encrypted at app level before storage
  refresh_token text,
  token_expires_at timestamptz,
  scopes text[] DEFAULT '{}',
  metadata jsonb DEFAULT '{}', -- service-specific data (username, profile_url, etc.)
  is_active boolean DEFAULT true,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, service_name, service_label)
);

ALTER TABLE public.agent_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON public.agent_credentials FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.agent_credentials FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.agent_credentials FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.agent_credentials FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Agent credential usage log: tracks every time an agent uses a credential
CREATE TABLE public.agent_credential_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credential_id uuid NOT NULL REFERENCES public.agent_credentials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  run_id uuid REFERENCES public.agent_runs(id) ON DELETE SET NULL,
  action_type text NOT NULL, -- e.g. 'post_tweet', 'send_email', 'read_dms'
  action_detail text,
  status text NOT NULL DEFAULT 'success', -- 'success', 'failed', 'rate_limited'
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_credential_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON public.agent_credential_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.agent_credential_usage FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Tier limits table: configurable per-tier agent limits
CREATE TABLE public.agent_tier_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tier text NOT NULL UNIQUE, -- 'free', 'starter', 'pro', 'enterprise'
  max_connected_services integer NOT NULL DEFAULT 2,
  max_daily_actions integer NOT NULL DEFAULT 10,
  max_autonomy_level text NOT NULL DEFAULT 'draft', -- 'read', 'draft', 'act', 'autopilot'
  features jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- No RLS on tier_limits - read publicly, managed by service role
ALTER TABLE public.agent_tier_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_all" ON public.agent_tier_limits FOR SELECT TO authenticated
  USING (true);

-- Seed tier limits
INSERT INTO public.agent_tier_limits (tier, max_connected_services, max_daily_actions, max_autonomy_level) VALUES
  ('free', 2, 10, 'draft'),
  ('starter', 5, 100, 'act'),
  ('pro', 20, 1000, 'autopilot'),
  ('enterprise', 100, 10000, 'autopilot');

-- updated_at trigger
CREATE TRIGGER update_agent_credentials_updated_at
  BEFORE UPDATE ON public.agent_credentials
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
