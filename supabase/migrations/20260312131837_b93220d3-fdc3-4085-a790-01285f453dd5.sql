
-- Email domains provisioned for users (purchased via VTB/Porkbun)
CREATE TABLE public.email_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  domain TEXT NOT NULL,
  source_domain TEXT, -- user's original domain this was modeled after
  registrar TEXT DEFAULT 'porkbun',
  status TEXT NOT NULL DEFAULT 'provisioning', -- provisioning, warming, active, paused, suspended
  dns_verified BOOLEAN DEFAULT false,
  dkim_verified BOOLEAN DEFAULT false,
  dmarc_verified BOOLEAN DEFAULT false,
  inframail_hosted BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(domain)
);

-- Email identities (mailboxes) on provisioned domains
CREATE TABLE public.email_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  domain_id UUID NOT NULL REFERENCES public.email_domains(id) ON DELETE CASCADE,
  email_address TEXT NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  warming_status TEXT DEFAULT 'pending', -- pending, warming, ready, promoted, paused
  warming_score INTEGER DEFAULT 0,
  daily_send_limit INTEGER DEFAULT 20,
  total_sends INTEGER DEFAULT 0,
  promoted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Email campaigns created by users or agents
CREATE TABLE public.email_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  agent_run_id UUID REFERENCES public.agent_runs(id),
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft', -- draft, active, paused, completed, archived
  settings JSONB NOT NULL DEFAULT '{}',
  steps JSONB NOT NULL DEFAULT '[]',
  emails_sent INTEGER DEFAULT 0,
  emails_opened INTEGER DEFAULT 0,
  emails_replied INTEGER DEFAULT 0,
  emails_bounced INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Campaign contacts (recipients in a sequence)
CREATE TABLE public.campaign_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  campaign_id UUID NOT NULL REFERENCES public.email_campaigns(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  company_name TEXT,
  title TEXT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, active, replied, completed, unsubscribed, bounced, sunset, suppressed
  current_step TEXT DEFAULT 'not_started',
  last_contacted_at TIMESTAMPTZ,
  next_action_at TIMESTAMPTZ,
  priority INTEGER DEFAULT 5,
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Email tracking (opens, clicks, bounces)
CREATE TABLE public.email_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  campaign_id UUID REFERENCES public.email_campaigns(id),
  recipient_email TEXT NOT NULL,
  subject TEXT,
  from_email TEXT,
  message_id TEXT,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  sent_at TIMESTAMPTZ DEFAULT now(),
  delivered_at TIMESTAMPTZ,
  opened_at TIMESTAMPTZ,
  clicked_at TIMESTAMPTZ,
  bounced_at TIMESTAMPTZ,
  complained_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}'
);

-- Unsubscribe list
CREATE TABLE public.email_unsubscribes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, email)
);

-- Enable RLS on all tables
ALTER TABLE public.email_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_identities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_unsubscribes ENABLE ROW LEVEL SECURITY;

-- RLS policies: users can only access their own data
CREATE POLICY "select_own" ON public.email_domains FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.email_domains FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.email_domains FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.email_domains FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON public.email_identities FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.email_identities FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.email_identities FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.email_identities FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON public.email_campaigns FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.email_campaigns FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.email_campaigns FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.email_campaigns FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON public.campaign_contacts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.campaign_contacts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.campaign_contacts FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.campaign_contacts FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON public.email_tracking FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.email_tracking FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.email_tracking FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "select_own" ON public.email_unsubscribes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.email_unsubscribes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.email_unsubscribes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- updated_at triggers
CREATE TRIGGER update_email_domains_updated_at BEFORE UPDATE ON public.email_domains FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_email_identities_updated_at BEFORE UPDATE ON public.email_identities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_email_campaigns_updated_at BEFORE UPDATE ON public.email_campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_campaign_contacts_updated_at BEFORE UPDATE ON public.campaign_contacts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
