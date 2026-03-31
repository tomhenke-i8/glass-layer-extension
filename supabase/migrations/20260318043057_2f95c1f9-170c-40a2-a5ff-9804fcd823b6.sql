
-- Create task_outputs table for universal tool result capture
CREATE TABLE public.task_outputs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tool_id TEXT NOT NULL,
  task_id TEXT,
  title TEXT NOT NULL DEFAULT 'Untitled Output',
  format TEXT NOT NULL DEFAULT 'markdown',
  content TEXT NOT NULL DEFAULT '',
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.task_outputs ENABLE ROW LEVEL SECURITY;

-- Users can read their own outputs
CREATE POLICY "Users can read own outputs"
  ON public.task_outputs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Users can insert their own outputs
CREATE POLICY "Users can insert own outputs"
  ON public.task_outputs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own outputs
CREATE POLICY "Users can delete own outputs"
  ON public.task_outputs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Index for fast user lookups
CREATE INDEX idx_task_outputs_user_id ON public.task_outputs (user_id, created_at DESC);
