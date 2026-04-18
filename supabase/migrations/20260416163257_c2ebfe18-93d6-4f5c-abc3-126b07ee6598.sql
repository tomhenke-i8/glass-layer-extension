
-- Memory feedback table for thumbs up/down signals
CREATE TABLE public.memory_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_id uuid NOT NULL REFERENCES public.shared_memory(id) ON DELETE CASCADE,
  signal smallint NOT NULL CHECK (signal IN (-1, 1)),
  context text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, memory_id)
);

ALTER TABLE public.memory_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own feedback"
  ON public.memory_feedback
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_memory_feedback_memory ON public.memory_feedback(memory_id);
CREATE INDEX idx_memory_feedback_user ON public.memory_feedback(user_id);

-- Replace match_shared_memory to boost/penalize by feedback
CREATE OR REPLACE FUNCTION public.match_shared_memory(
  query_embedding vector(1536),
  match_user_id uuid,
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 20,
  filter_source_app text DEFAULT NULL,
  filter_event_type text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  event_type text,
  payload jsonb,
  source_app text,
  source_product text,
  source_artifact_id text,
  metadata jsonb,
  created_at timestamptz,
  similarity float
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sm.id,
    sm.event_type,
    sm.payload,
    sm.source_app,
    sm.source_product,
    sm.source_artifact_id,
    sm.metadata,
    sm.created_at,
    -- Boost +5% for thumbs-up, penalize -10% for thumbs-down
    (1 - (sm.embedding <=> query_embedding))
      * CASE
          WHEN mf.signal = 1 THEN 1.05
          WHEN mf.signal = -1 THEN 0.90
          ELSE 1.0
        END AS similarity
  FROM public.shared_memory sm
  LEFT JOIN public.memory_feedback mf
    ON mf.memory_id = sm.id AND mf.user_id = match_user_id
  WHERE sm.user_id = match_user_id
    AND sm.embedding IS NOT NULL
    AND 1 - (sm.embedding <=> query_embedding) > match_threshold
    AND (filter_source_app IS NULL OR sm.source_app = filter_source_app)
    AND (filter_event_type IS NULL OR sm.event_type = filter_event_type)
  ORDER BY similarity DESC
  LIMIT match_count;
END;
$$;
