
-- Agent runs: tracks each autonomous agent execution
CREATE TABLE public.agent_runs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'planning',
  goal text NOT NULL,
  plan_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  current_step integer NOT NULL DEFAULT 0,
  total_steps integer NOT NULL DEFAULT 0,
  execution_mode text NOT NULL DEFAULT 'local',
  error_message text,
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  completed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Agent actions: individual action log with consent tracking
CREATE TABLE public.agent_actions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  run_id uuid NOT NULL REFERENCES public.agent_runs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  step_index integer NOT NULL DEFAULT 0,
  action_type text NOT NULL,
  description text NOT NULL,
  target_url text,
  screenshot_url text,
  consent_required boolean NOT NULL DEFAULT true,
  consent_given boolean NOT NULL DEFAULT false,
  consent_at timestamp with time zone,
  result_status text NOT NULL DEFAULT 'pending',
  result_data jsonb DEFAULT '{}'::jsonb,
  error_message text,
  executed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Marketplace agents table
CREATE TABLE public.marketplace_agents (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  short_description text,
  category text NOT NULL DEFAULT 'general',
  subcategory text,
  template_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  icon_url text,
  install_count integer NOT NULL DEFAULT 0,
  rating_sum numeric NOT NULL DEFAULT 0,
  rating_count integer NOT NULL DEFAULT 0,
  is_verified boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  price_cents integer NOT NULL DEFAULT 0,
  version text NOT NULL DEFAULT '1.0.0',
  tags text[] NOT NULL DEFAULT '{}'::text[],
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Marketplace installs
CREATE TABLE public.marketplace_installs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  agent_id uuid NOT NULL REFERENCES public.marketplace_agents(id) ON DELETE CASCADE,
  installed_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, agent_id)
);

-- RLS for agent_runs
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_own" ON public.agent_runs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.agent_runs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.agent_runs FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.agent_runs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS for agent_actions
ALTER TABLE public.agent_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_own" ON public.agent_actions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.agent_actions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.agent_actions FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- RLS for marketplace_agents
ALTER TABLE public.marketplace_agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_published" ON public.marketplace_agents FOR SELECT TO authenticated USING (is_published = true OR auth.uid() = creator_id);
CREATE POLICY "insert_own" ON public.marketplace_agents FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);
CREATE POLICY "update_own" ON public.marketplace_agents FOR UPDATE TO authenticated USING (auth.uid() = creator_id);
CREATE POLICY "delete_own" ON public.marketplace_agents FOR DELETE TO authenticated USING (auth.uid() = creator_id);

-- RLS for marketplace_installs
ALTER TABLE public.marketplace_installs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_own" ON public.marketplace_installs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.marketplace_installs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.marketplace_installs FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Enable realtime for agent_runs and agent_actions
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_runs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_actions;

-- Updated_at triggers
CREATE TRIGGER update_agent_runs_updated_at BEFORE UPDATE ON public.agent_runs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_marketplace_agents_updated_at BEFORE UPDATE ON public.marketplace_agents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
