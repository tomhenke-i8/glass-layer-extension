
-- Delete orphaned rows with null user_id (created by old edge functions without auth)
DELETE FROM public.coaching_sessions WHERE user_id IS NULL;
DELETE FROM public.daily_reports WHERE user_id IS NULL;

-- Now safely make user_id NOT NULL
ALTER TABLE public.coaching_sessions ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.daily_reports ALTER COLUMN user_id SET NOT NULL;

-- Service role policies for edge functions
CREATE POLICY "Service role can insert sessions"
  ON public.coaching_sessions FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can insert reports"
  ON public.daily_reports FOR INSERT
  TO service_role
  WITH CHECK (true);
