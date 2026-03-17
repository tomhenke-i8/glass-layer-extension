
-- Review sessions: a collection of annotated feedback items
CREATE TABLE public.review_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled Review',
  description TEXT,
  target_url TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Individual feedback items within a session
CREATE TABLE public.review_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.review_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  screenshot_url TEXT,
  page_url TEXT,
  page_title TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.review_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for review_sessions
CREATE POLICY "Users can view own review sessions"
  ON public.review_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own review sessions"
  ON public.review_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own review sessions"
  ON public.review_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own review sessions"
  ON public.review_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS policies for review_items
CREATE POLICY "Users can view own review items"
  ON public.review_items FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own review items"
  ON public.review_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own review items"
  ON public.review_items FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own review items"
  ON public.review_items FOR DELETE
  USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_review_sessions_updated_at
  BEFORE UPDATE ON public.review_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_review_items_updated_at
  BEFORE UPDATE ON public.review_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for screenshots
INSERT INTO storage.buckets (id, name, public) VALUES ('review-screenshots', 'review-screenshots', false);

CREATE POLICY "Users can upload review screenshots"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'review-screenshots' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own review screenshots"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-screenshots' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own review screenshots"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'review-screenshots' AND auth.uid()::text = (storage.foldername(name))[1]);
