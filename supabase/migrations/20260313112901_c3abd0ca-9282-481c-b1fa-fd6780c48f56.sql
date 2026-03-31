
-- Earned-trust consent progression tracking
CREATE TABLE public.task_trust_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  task_type TEXT NOT NULL,
  successful_runs INTEGER NOT NULL DEFAULT 0,
  total_runs INTEGER NOT NULL DEFAULT 0,
  consent_tier TEXT NOT NULL DEFAULT 'confirm',
  last_run_at TIMESTAMPTZ,
  auto_promoted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, task_type)
);

ALTER TABLE public.task_trust_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own trust scores"
ON public.task_trust_scores FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own trust scores"
ON public.task_trust_scores FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own trust scores"
ON public.task_trust_scores FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Shared pages for consumer collaboration (synced lists, etc.)
CREATE TABLE public.shared_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  page_type TEXT NOT NULL DEFAULT 'general',
  content JSONB NOT NULL DEFAULT '{}',
  is_public BOOLEAN NOT NULL DEFAULT true,
  collaborator_ids UUID[] DEFAULT '{}',
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shared_pages ENABLE ROW LEVEL SECURITY;

-- Anyone can view public pages
CREATE POLICY "Anyone can view public shared pages"
ON public.shared_pages FOR SELECT
TO anon, authenticated
USING (is_public = true);

-- Owner can do everything
CREATE POLICY "Owners can manage own pages"
ON public.shared_pages FOR ALL
TO authenticated
USING (auth.uid() = owner_id);

-- Collaborators can view
CREATE POLICY "Collaborators can view shared pages"
ON public.shared_pages FOR SELECT
TO authenticated
USING (auth.uid() = ANY(collaborator_ids));

-- Enable realtime for shared pages
ALTER PUBLICATION supabase_realtime ADD TABLE public.shared_pages;

-- User creations gallery (replaces mock data)
CREATE TABLE public.user_creations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  creation_type TEXT NOT NULL DEFAULT 'micro-site',
  status TEXT NOT NULL DEFAULT 'draft',
  content JSONB NOT NULL DEFAULT '{}',
  thumbnail_url TEXT,
  share_url TEXT,
  shared_page_id UUID REFERENCES public.shared_pages(id),
  view_count INTEGER NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_creations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own creations"
ON public.user_creations FOR ALL
TO authenticated
USING (auth.uid() = user_id);
