
CREATE TABLE public.social_interactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  platform TEXT NOT NULL,
  post_url TEXT,
  post_author_handle TEXT,
  post_author_name TEXT,
  original_post_text TEXT NOT NULL,
  response_text TEXT NOT NULL,
  response_tone TEXT,
  response_type TEXT DEFAULT 'strategic_reply',
  relevance_score INTEGER,
  strategy_context_name TEXT,
  user_intent TEXT,
  copied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.social_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own interactions"
  ON public.social_interactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own interactions"
  ON public.social_interactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own interactions"
  ON public.social_interactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX idx_social_interactions_user_id ON public.social_interactions(user_id);
CREATE INDEX idx_social_interactions_platform ON public.social_interactions(platform);
CREATE INDEX idx_social_interactions_post_author ON public.social_interactions(post_author_handle);
