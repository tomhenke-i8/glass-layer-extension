
-- Skill performance tracking: stores validate-output scores per task execution
CREATE TABLE public.skill_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  task_id TEXT NOT NULL,
  skill_id TEXT,
  source_function TEXT,
  overall_score INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false,
  evidence_density INTEGER,
  specificity_score INTEGER,
  quantification_rate INTEGER,
  structure_score INTEGER,
  dimensions_covered INTEGER,
  dimensions_expected INTEGER,
  criteria_met INTEGER,
  criteria_total INTEGER,
  flags_count INTEGER DEFAULT 0,
  execution_context JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for aggregation queries
CREATE INDEX idx_skill_perf_task ON public.skill_performance (task_id, created_at DESC);
CREATE INDEX idx_skill_perf_user ON public.skill_performance (user_id, created_at DESC);

-- RLS
ALTER TABLE public.skill_performance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own skill performance"
  ON public.skill_performance FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Service can insert skill performance"
  ON public.skill_performance FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Discovered task patterns: auto-generated templates from repeated user sessions
CREATE TABLE public.discovered_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  description TEXT,
  prompt TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Discovered',
  icon TEXT NOT NULL DEFAULT 'Sparkles',
  source_sessions INTEGER NOT NULL DEFAULT 1,
  avg_score NUMERIC(5,2),
  confidence NUMERIC(3,2) NOT NULL DEFAULT 0.5,
  is_promoted BOOLEAN NOT NULL DEFAULT false,
  discovered_by UUID,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_discovered_tasks_promoted ON public.discovered_tasks (is_promoted, confidence DESC);

ALTER TABLE public.discovered_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read promoted discovered tasks"
  ON public.discovered_tasks FOR SELECT
  TO authenticated
  USING (is_promoted = true OR discovered_by = auth.uid());

CREATE POLICY "Service can insert discovered tasks"
  ON public.discovered_tasks FOR INSERT
  TO authenticated
  WITH CHECK (discovered_by = auth.uid());
