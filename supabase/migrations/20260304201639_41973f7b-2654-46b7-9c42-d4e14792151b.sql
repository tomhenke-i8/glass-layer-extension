
-- Cross-product shared memory table for data bridge
CREATE TABLE public.shared_memory (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  source_product TEXT NOT NULL DEFAULT 'glassai',
  event_type TEXT NOT NULL DEFAULT 'observation',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload_hash TEXT GENERATED ALWAYS AS (md5(payload::text)) STORED,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Unique constraint for deduplication
ALTER TABLE public.shared_memory ADD CONSTRAINT shared_memory_dedup UNIQUE (user_id, source_product, event_type, payload_hash);

-- Indexes
CREATE INDEX idx_shared_memory_user ON public.shared_memory (user_id);
CREATE INDEX idx_shared_memory_source ON public.shared_memory (source_product);
CREATE INDEX idx_shared_memory_created ON public.shared_memory (created_at DESC);

-- Enable RLS
ALTER TABLE public.shared_memory ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own shared memory"
  ON public.shared_memory FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own shared memory"
  ON public.shared_memory FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own shared memory"
  ON public.shared_memory FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage shared memory"
  ON public.shared_memory FOR ALL
  USING (true) WITH CHECK (true);
