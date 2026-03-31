
-- Create glass_paths table for Sentinel curated navigation paths
CREATE TABLE public.glass_paths (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  domain TEXT NOT NULL,
  intent_name TEXT NOT NULL,
  labels TEXT[] NOT NULL DEFAULT '{}',
  url_patterns TEXT[] NOT NULL DEFAULT '{}',
  verified_status TEXT NOT NULL DEFAULT 'draft',
  steps JSONB NOT NULL DEFAULT '[]',
  selectors JSONB DEFAULT '{}',
  plan_text TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index for the extension's REST filter: domain + verified_status
CREATE INDEX idx_glass_paths_domain_status ON public.glass_paths (domain, verified_status);

-- RLS: anon can read demo_ready paths (extension uses anon key)
ALTER TABLE public.glass_paths ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can read demo_ready paths"
  ON public.glass_paths
  FOR SELECT
  TO anon
  USING (verified_status = 'demo_ready');

CREATE POLICY "Authenticated can read all paths"
  ON public.glass_paths
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated can manage paths"
  ON public.glass_paths
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
