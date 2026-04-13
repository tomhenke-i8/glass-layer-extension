-- Fix 1: Replace sensitive-docs storage policies with path-based ownership

DROP POLICY IF EXISTS "Authenticated users can read sensitive docs" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload sensitive docs" ON storage.objects;

CREATE POLICY "Users can read own sensitive docs"
ON storage.objects FOR SELECT
TO authenticated
USING (
  (bucket_id = 'sensitive-docs'::text)
  AND ((storage.foldername(name))[1] = (auth.uid())::text)
);

CREATE POLICY "Users can upload own sensitive docs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  (bucket_id = 'sensitive-docs'::text)
  AND ((storage.foldername(name))[1] = (auth.uid())::text)
);

CREATE POLICY "Users can delete own sensitive docs"
ON storage.objects FOR DELETE
TO authenticated
USING (
  (bucket_id = 'sensitive-docs'::text)
  AND ((storage.foldername(name))[1] = (auth.uid())::text)
);

-- Fix 2: Create a secure view for agent_credentials that excludes tokens
-- Then restrict the RLS SELECT policy to hide token columns by using a view

-- Drop existing overly-broad SELECT policy on agent_credentials if it exists
-- and replace with one that only allows metadata access

-- First, let's create a view that excludes sensitive token fields
CREATE OR REPLACE VIEW public.agent_credentials_safe AS
SELECT
  id,
  user_id,
  service_name,
  service_label,
  scopes,
  is_active,
  last_used_at,
  token_expires_at,
  metadata,
  created_at,
  updated_at
FROM public.agent_credentials;

-- Grant select on the safe view to authenticated users
GRANT SELECT ON public.agent_credentials_safe TO authenticated;

-- Revoke direct SELECT on the token columns from anon and authenticated
-- We need to use column-level grants: revoke all then re-grant non-sensitive columns
REVOKE SELECT ON public.agent_credentials FROM anon, authenticated;
GRANT SELECT (id, user_id, service_name, service_label, scopes, is_active, last_used_at, token_expires_at, metadata, created_at, updated_at) ON public.agent_credentials TO authenticated;