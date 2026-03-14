
-- Agent Workflows table for composable agent chaining
CREATE TABLE public.agent_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- steps format: [{ "step_index": 0, "template_id": "uuid", "label": "Site Audit", "config": {}, "pass_output_as": "context" }]
  is_active BOOLEAN NOT NULL DEFAULT true,
  category TEXT NOT NULL DEFAULT 'custom',
  tags TEXT[] NOT NULL DEFAULT '{}',
  run_count INTEGER NOT NULL DEFAULT 0,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add workflow_id to agent_runs for chaining tracking
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS workflow_id UUID REFERENCES public.agent_workflows(id);
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS workflow_step_index INTEGER DEFAULT 0;
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS parent_run_id UUID REFERENCES public.agent_runs(id);
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS crm_synced BOOLEAN NOT NULL DEFAULT false;

-- Enable RLS
ALTER TABLE public.agent_workflows ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can manage own workflows" ON public.agent_workflows
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Update trigger
CREATE TRIGGER update_agent_workflows_updated_at
  BEFORE UPDATE ON public.agent_workflows
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime for workflows
ALTER PUBLICATION supabase_realtime ADD TABLE public.agent_workflows;
