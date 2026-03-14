-- 1. BOOKINGS: Enforce user_id matches booking page owner in RLS
DROP POLICY IF EXISTS "insert_public_validated" ON public.bookings;
CREATE POLICY "insert_public_validated" ON public.bookings
  FOR INSERT TO anon
  WITH CHECK (
    booking_page_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM booking_pages bp 
      WHERE bp.id = booking_page_id 
      AND bp.is_active = true 
      AND bp.user_id = bookings.user_id
    )
  );

-- 2. TASK_TRUST_SCORES: Remove user INSERT, service-role only
DROP POLICY IF EXISTS "Users can insert own trust scores" ON public.task_trust_scores;

-- 3. POPULAR_QUERIES: Lock down anon SELECT + authenticated INSERT
DROP POLICY IF EXISTS "Anyone can read popular queries" ON public.popular_queries;
CREATE POLICY "authenticated_read_queries" ON public.popular_queries
  FOR SELECT TO authenticated USING (true);

-- Fix the authenticated insert policy
DROP POLICY IF EXISTS "Authenticated can insert queries" ON public.popular_queries;
DROP POLICY IF EXISTS "insert_own" ON public.popular_queries;