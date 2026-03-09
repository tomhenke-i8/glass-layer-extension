ALTER TABLE public.user_preferences 
ADD COLUMN IF NOT EXISTS ai_coaching_style text NOT NULL DEFAULT 'concise',
ADD COLUMN IF NOT EXISTS retention_days integer NOT NULL DEFAULT 30;