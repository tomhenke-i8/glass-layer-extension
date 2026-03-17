
-- Pinned quick actions for user dashboards
CREATE TABLE public.pinned_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  task_key TEXT NOT NULL,
  task_title TEXT NOT NULL,
  task_description TEXT,
  task_icon TEXT DEFAULT 'Zap',
  task_action TEXT NOT NULL,
  task_tag TEXT DEFAULT 'Pinned',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, task_key)
);

ALTER TABLE public.pinned_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own pins"
ON public.pinned_tasks FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own pins"
ON public.pinned_tasks FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pins"
ON public.pinned_tasks FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own pins"
ON public.pinned_tasks FOR DELETE
USING (auth.uid() = user_id);
