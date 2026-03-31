
-- Phase 1: contact_emails table for multi-email support
CREATE TABLE public.contact_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email_address TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT 'primary',
  is_primary BOOLEAN NOT NULL DEFAULT false,
  source TEXT NOT NULL DEFAULT 'manual',
  verified_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(contact_id, email_address)
);

ALTER TABLE public.contact_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contact emails"
  ON public.contact_emails FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own contact emails"
  ON public.contact_emails FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own contact emails"
  ON public.contact_emails FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own contact emails"
  ON public.contact_emails FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Phase 1: bridge_exports table for cross-project data handoffs
CREATE TABLE public.bridge_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  export_type TEXT NOT NULL DEFAULT 'contact',
  source_project TEXT NOT NULL DEFAULT 'glassai',
  source_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bridge_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own bridge exports"
  ON public.bridge_exports FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own bridge exports"
  ON public.bridge_exports FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own bridge exports"
  ON public.bridge_exports FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

-- Migrate existing contacts.email into contact_emails
INSERT INTO public.contact_emails (contact_id, user_id, email_address, label, is_primary, source)
SELECT id, user_id, email, 'primary', true, COALESCE(source, 'manual')
FROM public.contacts
WHERE email IS NOT NULL AND email != '';

-- Index for fast lookups
CREATE INDEX idx_contact_emails_contact_id ON public.contact_emails(contact_id);
CREATE INDEX idx_contact_emails_email ON public.contact_emails(email_address);
CREATE INDEX idx_bridge_exports_user_status ON public.bridge_exports(user_id, status);
CREATE INDEX idx_bridge_exports_type ON public.bridge_exports(export_type);
