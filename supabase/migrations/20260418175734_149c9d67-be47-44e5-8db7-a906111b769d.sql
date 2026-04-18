-- First-admin bootstrap: allow a signed-in user to insert an admin row for
-- themselves ONLY when no admin row exists yet. After the first admin is
-- created, this policy is effectively closed and the existing
-- "admins_manage_roles" policy takes over.
CREATE POLICY "first_admin_bootstrap"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND role = 'admin'::app_role
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles ur WHERE ur.role = 'admin'::app_role
  )
);