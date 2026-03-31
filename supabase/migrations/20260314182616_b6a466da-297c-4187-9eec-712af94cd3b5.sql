-- 1. SUBSCRIPTIONS: Remove user INSERT + UPDATE (keep only SELECT)
DROP POLICY "Users can insert own subscription" ON public.subscriptions;
DROP POLICY "Users can update own subscription" ON public.subscriptions;

-- 2. WAITLIST: Fix anon INSERT to prevent self-approval
DROP POLICY "insert_any" ON public.waitlist;
CREATE POLICY "insert_waitlist_safe" ON public.waitlist
  FOR INSERT TO public
  WITH CHECK (is_approved = false AND invite_code IS NULL AND used_at IS NULL AND used_by IS NULL);

-- 3. TASK_TRUST_SCORES: Remove user UPDATE
DROP POLICY "Users can update own trust scores" ON public.task_trust_scores;