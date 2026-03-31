
CREATE TABLE public.report_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shared_page_id UUID REFERENCES public.shared_pages(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('useful', 'somewhat', 'not_useful')),
  accuracy_rating TEXT CHECK (accuracy_rating IN ('spot_on', 'mostly', 'missed_mark')),
  comment TEXT,
  respondent_email TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.report_feedback ENABLE ROW LEVEL SECURITY;

-- Anyone can submit feedback (public-facing pages)
CREATE POLICY "Anyone can insert feedback" ON public.report_feedback
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Only page owners can read feedback
CREATE POLICY "Page owners can read feedback" ON public.report_feedback
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shared_pages sp
      WHERE sp.id = report_feedback.shared_page_id
      AND sp.owner_id = auth.uid()
    )
  );
