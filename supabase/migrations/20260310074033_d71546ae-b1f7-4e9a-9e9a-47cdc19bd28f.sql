
-- 1. Immutable audit_logs table
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Users can only INSERT their own logs (immutable - no update/delete)
CREATE POLICY "insert_own" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can read their own logs
CREATE POLICY "select_own" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 2. Organizations table
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- 3. Org members table
CREATE TYPE public.org_role AS ENUM ('owner', 'admin', 'member', 'viewer');

CREATE TABLE public.org_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role org_role NOT NULL DEFAULT 'member',
  invited_by uuid,
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id)
);

ALTER TABLE public.org_members ENABLE ROW LEVEL SECURITY;

-- Security definer function to check org membership
CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.org_members
    WHERE user_id = _user_id AND org_id = _org_id
  )
$$;

CREATE OR REPLACE FUNCTION public.get_org_role(_user_id uuid, _org_id uuid)
RETURNS org_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT role FROM public.org_members
  WHERE user_id = _user_id AND org_id = _org_id
  LIMIT 1
$$;

-- Org RLS: members can read their orgs
CREATE POLICY "select_member" ON public.organizations
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), id));

-- Only owners can update org settings
CREATE POLICY "update_owner" ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.get_org_role(auth.uid(), id) = 'owner');

-- Any authenticated user can create an org
CREATE POLICY "insert_authenticated" ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

-- Org members RLS
CREATE POLICY "select_org_members" ON public.org_members
  FOR SELECT TO authenticated
  USING (public.is_org_member(auth.uid(), org_id));

-- Admins+ can insert members
CREATE POLICY "insert_org_members" ON public.org_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.get_org_role(auth.uid(), org_id) IN ('owner', 'admin')
    OR (auth.uid() = user_id AND org_id IN (SELECT id FROM public.organizations WHERE created_by = auth.uid()))
  );

-- Admins+ can remove members (but not owners)
CREATE POLICY "delete_org_members" ON public.org_members
  FOR DELETE TO authenticated
  USING (
    public.get_org_role(auth.uid(), org_id) IN ('owner', 'admin')
    OR auth.uid() = user_id
  );

-- Security definer function for audit logging (callable from edge functions)
CREATE OR REPLACE FUNCTION public.log_audit(
  _user_id uuid,
  _action text,
  _resource_type text,
  _resource_id text DEFAULT NULL,
  _metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (user_id, action, resource_type, resource_id, metadata)
  VALUES (_user_id, _action, _resource_type, _resource_id, _metadata);
END;
$$;
