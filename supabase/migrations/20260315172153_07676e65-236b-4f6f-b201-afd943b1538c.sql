
CREATE TABLE public.session_archives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  session_title text NOT NULL DEFAULT 'Untitled Session',
  summary text,
  topics text[] DEFAULT '{}',
  decisions_made jsonb DEFAULT '[]',
  files_changed text[] DEFAULT '{}',
  requests_log jsonb DEFAULT '[]',
  raw_transcript text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.session_archives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON public.session_archives FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.session_archives FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.session_archives FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.session_archives FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_session_archives_updated_at
  BEFORE UPDATE ON public.session_archives
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
