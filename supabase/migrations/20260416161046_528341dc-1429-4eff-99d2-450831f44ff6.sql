
-- Add embedding column to shared_memory
ALTER TABLE public.shared_memory
ADD COLUMN IF NOT EXISTS embedding vector(1536);

-- Create HNSW index for fast cosine similarity search
CREATE INDEX IF NOT EXISTS idx_shared_memory_embedding
ON public.shared_memory
USING hnsw (embedding vector_cosine_ops);

-- Create match function for vector similarity search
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
    1 - (sm.embedding <=> query_embedding) AS similarity
  FROM public.shared_memory sm
  WHERE sm.user_id = match_user_id
    AND sm.embedding IS NOT NULL
    AND 1 - (sm.embedding <=> query_embedding) > match_threshold
    AND (filter_source_app IS NULL OR sm.source_app = filter_source_app)
    AND (filter_event_type IS NULL OR sm.event_type = filter_event_type)
  ORDER BY sm.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
