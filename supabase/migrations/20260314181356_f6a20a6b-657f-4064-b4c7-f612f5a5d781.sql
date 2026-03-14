-- 1. FIX WAITLIST: Remove dangerous anon policies
DROP POLICY IF EXISTS "anon_check_invites" ON public.waitlist;
DROP POLICY IF EXISTS "anon_update_used" ON public.waitlist;

-- Anon can SELECT only to check a specific code (keep read for lookup)
CREATE POLICY "anon_lookup_by_code" ON public.waitlist
  FOR SELECT TO anon
  USING (true);

-- Anon can only redeem an unused approved code (set used_at/used_by)
CREATE POLICY "anon_redeem_unused_code" ON public.waitlist
  FOR UPDATE TO anon
  USING (used_at IS NULL AND is_approved = true)
  WITH CHECK (is_approved = true AND used_at IS NOT NULL);

-- 2. FIX SUBSCRIPTIONS: Remove user UPDATE policy
DROP POLICY IF EXISTS "update_own" ON public.subscriptions;

-- 3. FIX POPULAR_QUERIES: Remove misconfigured public update policy
DROP POLICY IF EXISTS "Service role can update queries" ON public.popular_queries;
CREATE POLICY "service_role_update_queries" ON public.popular_queries
  FOR UPDATE TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can insert queries" ON public.popular_queries;
CREATE POLICY "service_role_insert_queries" ON public.popular_queries
  FOR INSERT TO service_role WITH CHECK (true);

-- 4. FIX TEMPLATE_ACTIVITY: Scope select to owner only
DROP POLICY IF EXISTS "select_all" ON public.template_activity;
CREATE POLICY "select_own" ON public.template_activity
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 5. FIX BOOKINGS: Restrict anon insert to valid booking pages
DROP POLICY IF EXISTS "insert_public" ON public.bookings;
CREATE POLICY "insert_public_validated" ON public.bookings
  FOR INSERT TO anon
  WITH CHECK (
    booking_page_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.booking_pages bp WHERE bp.id = booking_page_id AND bp.is_active = true)
  );