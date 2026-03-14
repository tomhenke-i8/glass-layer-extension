-- Fix subscriptions: remove UPDATE policy entirely (was missed - might have been re-detected from insert_own)
DROP POLICY IF EXISTS "update_own" ON public.subscriptions;
DROP POLICY IF EXISTS "insert_own" ON public.subscriptions;

-- Fix task_trust_scores: remove user UPDATE to prevent consent_tier manipulation
DROP POLICY IF EXISTS "update_own" ON public.task_trust_scores;

-- Fix booking_availability: scope anon SELECT to active pages only
DROP POLICY IF EXISTS "select_public" ON public.booking_availability;
CREATE POLICY "select_active_public" ON public.booking_availability
  FOR SELECT TO anon
  USING (booking_page_id IN (SELECT id FROM booking_pages WHERE is_active = true));