
-- Shadow contacts table: the "mess" staging pool
CREATE TABLE public.shadow_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT,
  first_name TEXT,
  last_name TEXT,
  company TEXT,
  title TEXT,
  phone TEXT,
  source_account TEXT NOT NULL DEFAULT 'unknown',
  source_type TEXT NOT NULL DEFAULT 'import',
  last_seen_at TIMESTAMPTZ,
  interaction_count INTEGER NOT NULL DEFAULT 0,
  confidence_score NUMERIC(3,2) DEFAULT 0.00,
  merge_group_id UUID,
  promoted_at TIMESTAMPTZ,
  promoted_contact_id UUID REFERENCES public.contacts(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_shadow_contacts_user_id ON public.shadow_contacts(user_id);
CREATE INDEX idx_shadow_contacts_email ON public.shadow_contacts(email);
CREATE INDEX idx_shadow_contacts_merge_group ON public.shadow_contacts(merge_group_id) WHERE merge_group_id IS NOT NULL;
CREATE INDEX idx_shadow_contacts_promoted ON public.shadow_contacts(promoted_at) WHERE promoted_at IS NULL;
CREATE INDEX idx_shadow_contacts_source ON public.shadow_contacts(user_id, source_account);

-- Unique constraint: same email + source account per user
CREATE UNIQUE INDEX idx_shadow_contacts_dedup ON public.shadow_contacts(user_id, email, source_account);

-- Enable RLS
ALTER TABLE public.shadow_contacts ENABLE ROW LEVEL SECURITY;

-- RLS policies: users can only access their own shadow contacts
CREATE POLICY "Users can view own shadow contacts"
  ON public.shadow_contacts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own shadow contacts"
  ON public.shadow_contacts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own shadow contacts"
  ON public.shadow_contacts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own shadow contacts"
  ON public.shadow_contacts FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Auto-update updated_at
CREATE TRIGGER update_shadow_contacts_updated_at
  BEFORE UPDATE ON public.shadow_contacts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
