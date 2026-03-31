
CREATE TABLE public.memory_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  summary_month date NOT NULL,
  domain text NOT NULL,
  visit_count integer NOT NULL DEFAULT 0,
  data_types_captured jsonb NOT NULL DEFAULT '{}',
  key_entities jsonb NOT NULL DEFAULT '[]',
  pattern_summary text,
  raw_row_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Unique constraint: one summary per user per domain per month
CREATE UNIQUE INDEX idx_memory_summaries_unique 
  ON public.memory_summaries (user_id, summary_month, domain);

-- RLS
ALTER TABLE public.memory_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own summaries"
  ON public.memory_summaries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own summaries"
  ON public.memory_summaries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own summaries"
  ON public.memory_summaries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own summaries"
  ON public.memory_summaries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role access for the edge function
CREATE POLICY "Service role can manage summaries"
  ON public.memory_summaries FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
