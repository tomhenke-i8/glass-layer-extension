-- Fix waitlist: move lookup to service-role only, remove anon SELECT
DROP POLICY IF EXISTS "anon_lookup_by_code" ON public.waitlist;
DROP POLICY IF EXISTS "anon_redeem_unused_code" ON public.waitlist;

-- All waitlist operations go through edge functions with service_role
-- No direct anon access needed

-- Fix subscriptions: remove INSERT policy for authenticated users
DROP POLICY IF EXISTS "insert_own" ON public.subscriptions;

-- Subscription writes are service-role only (via Stripe webhooks / edge functions)