
-- Track popular chat queries for marketplace "taskisizing"
CREATE TABLE public.popular_queries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text text NOT NULL,
  normalized_query text NOT NULL,
  category text DEFAULT 'uncategorized',
  query_count integer DEFAULT 1,
  last_asked_at timestamptz DEFAULT now(),
  promoted_to_task boolean DEFAULT false,
  task_template_id uuid REFERENCES public.task_templates(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index for fast lookups
CREATE INDEX idx_popular_queries_normalized ON public.popular_queries(normalized_query);
CREATE INDEX idx_popular_queries_count ON public.popular_queries(query_count DESC);

-- Enable RLS
ALTER TABLE public.popular_queries ENABLE ROW LEVEL SECURITY;

-- Anyone can read popular queries (public catalog data)
CREATE POLICY "Anyone can read popular queries"
  ON public.popular_queries FOR SELECT
  USING (true);

-- Only authenticated users can insert (via edge function)
CREATE POLICY "Authenticated users can insert queries"
  ON public.popular_queries FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Only service role can update counts (via edge function)  
CREATE POLICY "Service role can update queries"
  ON public.popular_queries FOR UPDATE
  USING (true);
