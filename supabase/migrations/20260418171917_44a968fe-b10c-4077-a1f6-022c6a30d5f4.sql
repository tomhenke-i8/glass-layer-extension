-- 1. ROLE SYSTEM (standard secure pattern)
CREATE TYPE public.app_role AS ENUM ('admin', 'member');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "admins_view_roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "admins_manage_roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 2. EVAL SCENARIOS
CREATE TABLE public.eval_scenarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario_key text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  feature_area text NOT NULL,
  input_prompt text NOT NULL,
  expected_outcome text NOT NULL,
  rubric_must_have text[] NOT NULL DEFAULT '{}',
  rubric_nice_to_have text[] NOT NULL DEFAULT '{}',
  target_endpoint text,
  target_payload jsonb DEFAULT '{}',
  judge_model text NOT NULL DEFAULT 'google/gemini-2.5-pro',
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.eval_scenarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins_all_scenarios" ON public.eval_scenarios
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 3. EVAL BATCHES (one per "Run all" click)
CREATE TABLE public.eval_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'running',
  model_under_test text,
  prompt_version text,
  notes text,
  total_scenarios int NOT NULL DEFAULT 0,
  pass_count int NOT NULL DEFAULT 0,
  partial_count int NOT NULL DEFAULT 0,
  fail_count int NOT NULL DEFAULT 0,
  pass_rate numeric(5,2),
  total_latency_ms int,
  total_cost_cents int,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.eval_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins_all_batches" ON public.eval_batches
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_eval_batches_started ON public.eval_batches(started_at DESC);

-- 4. EVAL RUNS (per-scenario result inside a batch)
CREATE TABLE public.eval_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.eval_batches(id) ON DELETE CASCADE,
  scenario_id uuid NOT NULL REFERENCES public.eval_scenarios(id) ON DELETE CASCADE,
  scenario_key_snapshot text NOT NULL,
  feature_area_snapshot text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  verdict text,
  score numeric(5,2),
  agent_output text,
  judge_reasoning text,
  judge_must_have_hits text[] DEFAULT '{}',
  judge_must_have_misses text[] DEFAULT '{}',
  judge_nice_to_have_hits text[] DEFAULT '{}',
  error_message text,
  latency_ms int,
  cost_cents int,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.eval_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins_all_runs" ON public.eval_runs
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_eval_runs_batch ON public.eval_runs(batch_id);
CREATE INDEX idx_eval_runs_scenario ON public.eval_runs(scenario_id, created_at DESC);
CREATE INDEX idx_eval_runs_feature ON public.eval_runs(feature_area_snapshot, created_at DESC);

-- 5. updated_at triggers
CREATE TRIGGER eval_scenarios_updated_at
  BEFORE UPDATE ON public.eval_scenarios
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();