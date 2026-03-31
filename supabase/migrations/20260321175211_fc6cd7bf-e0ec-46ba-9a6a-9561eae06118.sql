
-- Engagement analytics table for tracking reply performance
CREATE TABLE public.social_reply_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  platform TEXT NOT NULL DEFAULT 'x',
  post_url TEXT,
  original_post_text TEXT,
  reply_text TEXT NOT NULL,
  tone TEXT,
  context_name TEXT,
  posted_at TIMESTAMPTZ DEFAULT now(),
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  reposts INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  clicked_profile BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.social_reply_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own analytics"
  ON public.social_reply_analytics
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
