
-- Social knowledge base: stores uploaded docs, tone settings, platform context per user
CREATE TABLE public.social_knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL DEFAULT 'document',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  platform TEXT,
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Social drafts: stores generated draft history
CREATE TABLE public.social_drafts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT 'x',
  source_url TEXT,
  source_text TEXT,
  user_angle TEXT,
  draft_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  posted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.social_knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own knowledge base" ON public.social_knowledge_base
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own drafts" ON public.social_drafts
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_social_kb_updated_at BEFORE UPDATE ON public.social_knowledge_base
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
