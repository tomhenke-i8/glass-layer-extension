CREATE TABLE public.error_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  error_type text NOT NULL DEFAULT 'unknown',
  error_message text,
  error_stack text,
  page_route text,
  component text,
  http_status integer,
  request_url text,
  user_agent text,
  metadata jsonb DEFAULT '{}',
  coaching_shown boolean DEFAULT false,
  coaching_action text,
  resolved boolean DEFAULT false,
  resolved_at timestamptz,
  resolved_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.error_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own error reports"
  ON public.error_reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own error reports"
  ON public.error_reports FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anon can insert error reports"
  ON public.error_reports FOR INSERT TO anon
  WITH CHECK (user_id IS NULL);

CREATE INDEX idx_error_reports_user ON public.error_reports(user_id);
CREATE INDEX idx_error_reports_created ON public.error_reports(created_at DESC);
CREATE INDEX idx_error_reports_resolved ON public.error_reports(resolved) WHERE resolved = false;