
-- Mesh warming pairs: tracks which graduated identity warms which newer identity
CREATE TABLE public.mesh_warming_pairs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warmer_email TEXT NOT NULL,
  warmee_email TEXT NOT NULL,
  warmer_domain_id UUID REFERENCES public.email_domains(id) ON DELETE SET NULL,
  warmee_domain_id UUID REFERENCES public.email_domains(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  pair_created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_exchange_at TIMESTAMPTZ,
  total_exchanges INT NOT NULL DEFAULT 0,
  warmee_score_at_start NUMERIC DEFAULT 0,
  warmee_score_current NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.mesh_warming_pairs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own warming pairs"
  ON public.mesh_warming_pairs FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Mesh warming messages: individual exchange records
CREATE TABLE public.mesh_warming_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pair_id UUID NOT NULL REFERENCES public.mesh_warming_pairs(id) ON DELETE CASCADE,
  direction TEXT NOT NULL DEFAULT 'outbound',
  subject TEXT,
  body_preview TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  delivered BOOLEAN DEFAULT false,
  opened BOOLEAN DEFAULT false,
  replied BOOLEAN DEFAULT false,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.mesh_warming_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own warming messages"
  ON public.mesh_warming_messages FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Client email configs: multi-tenant provisioning tracking
CREATE TABLE public.client_email_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL,
  client_slug TEXT NOT NULL UNIQUE,
  owner_user_id UUID NOT NULL,
  provider TEXT NOT NULL DEFAULT 'mailcow',
  domain TEXT NOT NULL,
  domain_id UUID REFERENCES public.email_domains(id) ON DELETE SET NULL,
  mailbox_count INT NOT NULL DEFAULT 0,
  dkim_configured BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending',
  mailcow_domain_id TEXT,
  smtp_host TEXT DEFAULT 'mail.myglassagent.ai',
  smtp_port INT DEFAULT 587,
  imap_host TEXT DEFAULT 'mail.myglassagent.ai',
  imap_port INT DEFAULT 993,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.client_email_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own client configs"
  ON public.client_email_configs FOR ALL
  TO authenticated
  USING (auth.uid() = owner_user_id)
  WITH CHECK (auth.uid() = owner_user_id);

-- Add updated_at triggers
CREATE TRIGGER update_mesh_warming_pairs_updated_at
  BEFORE UPDATE ON public.mesh_warming_pairs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_client_email_configs_updated_at
  BEFORE UPDATE ON public.client_email_configs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
