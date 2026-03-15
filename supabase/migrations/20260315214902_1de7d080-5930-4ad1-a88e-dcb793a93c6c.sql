ALTER TABLE public.session_archives 
ADD COLUMN IF NOT EXISTS pending_tasks jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS features_documented jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS changes_made jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS sentiment_signals jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS next_session_context text;