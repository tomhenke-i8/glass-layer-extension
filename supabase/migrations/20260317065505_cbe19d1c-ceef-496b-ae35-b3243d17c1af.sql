
-- User metrics / analytics events table
CREATE TABLE public.user_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  event_type text NOT NULL DEFAULT 'page_view',
  event_data jsonb DEFAULT '{}'::jsonb,
  page_path text,
  referrer text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast queries
CREATE INDEX idx_user_metrics_created_at ON public.user_metrics (created_at DESC);
CREATE INDEX idx_user_metrics_event_type ON public.user_metrics (event_type);
CREATE INDEX idx_user_metrics_user_id ON public.user_metrics (user_id);

-- RLS
ALTER TABLE public.user_metrics ENABLE ROW LEVEL SECURITY;

-- Users can insert their own metrics
CREATE POLICY "insert_own" ON public.user_metrics
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Only admins should read all metrics, but for now owner can see own
CREATE POLICY "select_own" ON public.user_metrics
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Allow anon inserts for tracking pre-auth page views
CREATE POLICY "anon_insert" ON public.user_metrics
  FOR INSERT TO anon
  WITH CHECK (true);

-- Enable realtime for live dashboard
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_metrics;
