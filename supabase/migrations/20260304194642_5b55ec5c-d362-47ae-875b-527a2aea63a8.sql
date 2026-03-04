
-- P3 Cloud Sync: behavioral_memory table for cross-device persistence
CREATE TABLE public.behavioral_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  value text NOT NULL,
  label text,
  domain text,
  source_url text,
  source_title text,
  field_name text,
  field_type text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for efficient queries
CREATE INDEX idx_behavioral_memory_user ON public.behavioral_memory(user_id);
CREATE INDEX idx_behavioral_memory_type ON public.behavioral_memory(type);
CREATE INDEX idx_behavioral_memory_domain ON public.behavioral_memory(domain);
CREATE INDEX idx_behavioral_memory_expires ON public.behavioral_memory(expires_at);
CREATE UNIQUE INDEX idx_behavioral_memory_dedup ON public.behavioral_memory(user_id, type, value, domain);

-- RLS
ALTER TABLE public.behavioral_memory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own memory"
  ON public.behavioral_memory FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own memory"
  ON public.behavioral_memory FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own memory"
  ON public.behavioral_memory FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own memory"
  ON public.behavioral_memory FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage memory"
  ON public.behavioral_memory FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
