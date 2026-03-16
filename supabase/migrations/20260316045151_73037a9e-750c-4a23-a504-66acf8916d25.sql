
-- Table to track batch-generated influencer audit reports
CREATE TABLE public.creator_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  influencer_name TEXT NOT NULL,
  influencer_number INTEGER,
  category TEXT,
  tier TEXT,
  platform TEXT DEFAULT 'YouTube',
  channel_url TEXT,
  website_url TEXT,
  subscribers TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  report_markdown TEXT,
  shared_page_id UUID,
  shared_page_slug TEXT,
  error_message TEXT,
  batch_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- RLS
ALTER TABLE public.creator_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reports"
  ON public.creator_reports FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own reports"
  ON public.creator_reports FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own reports"
  ON public.creator_reports FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid());

-- Trigger for updated_at
CREATE TRIGGER update_creator_reports_updated_at
  BEFORE UPDATE ON public.creator_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable realtime for progress tracking
ALTER PUBLICATION supabase_realtime ADD TABLE public.creator_reports;
