-- 1. ORG_MEMBERS: Prevent admin from inserting owner role
DROP POLICY IF EXISTS "insert_org_members" ON public.org_members;
CREATE POLICY "insert_org_members" ON public.org_members
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.get_org_role(auth.uid(), org_id) = 'owner')
    OR (public.get_org_role(auth.uid(), org_id) = 'admin' AND role != 'owner')
  );

-- 2. FEATURE_REQUESTS: Keep shared read (intentional for voting UI) but note it's by design
-- 3. FEATURE_REQUEST_VOTES: Same - shared visibility is needed for vote counts
-- These are intentional for the community feature request board