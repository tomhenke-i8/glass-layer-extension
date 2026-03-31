
CREATE TABLE public.template_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  template_id text NOT NULL,
  activity_type text NOT NULL DEFAULT 'run',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.template_activity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "insert_own" ON public.template_activity
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "select_all" ON public.template_activity
  FOR SELECT TO authenticated
  USING (true);

CREATE INDEX idx_template_activity_template ON public.template_activity(template_id);
CREATE INDEX idx_template_activity_type ON public.template_activity(activity_type);
CREATE INDEX idx_template_activity_created ON public.template_activity(created_at);
