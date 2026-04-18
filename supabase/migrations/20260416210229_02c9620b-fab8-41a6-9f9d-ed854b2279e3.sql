-- Leads table: raw, unverified prospect data (kept separate from CRM contacts)
CREATE TABLE public.leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  company_name TEXT,
  title TEXT,
  phone TEXT,
  location TEXT,
  -- Validation
  validation_status TEXT NOT NULL DEFAULT 'pending', -- pending, valid, invalid, risky, unknown
  validation_reason TEXT,
  validated_at TIMESTAMP WITH TIME ZONE,
  -- Provenance
  source TEXT NOT NULL DEFAULT 'csv_upload',
  list_name TEXT,
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  -- Engagement tracking (raw signals; promotion happens elsewhere)
  times_contacted INTEGER NOT NULL DEFAULT 0,
  last_contacted_at TIMESTAMP WITH TIME ZONE,
  replied_at TIMESTAMP WITH TIME ZONE,
  bounced_at TIMESTAMP WITH TIME ZONE,
  -- Promotion link to CRM
  promoted_contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  promoted_at TIMESTAMP WITH TIME ZONE,
  --
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, email)
);

CREATE INDEX idx_leads_user_id ON public.leads(user_id);
CREATE INDEX idx_leads_validation_status ON public.leads(user_id, validation_status);
CREATE INDEX idx_leads_list_name ON public.leads(user_id, list_name);
CREATE INDEX idx_leads_promoted ON public.leads(user_id, promoted_contact_id) WHERE promoted_contact_id IS NOT NULL;

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own leads"
  ON public.leads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own leads"
  ON public.leads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own leads"
  ON public.leads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own leads"
  ON public.leads FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();