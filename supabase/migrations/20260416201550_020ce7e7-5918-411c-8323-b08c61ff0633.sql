
CREATE TABLE public.deliverability_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  identity_id UUID REFERENCES public.email_identities(id) ON DELETE CASCADE,
  identity_email TEXT NOT NULL,
  warming_status TEXT,
  warming_score INTEGER,
  test_address TEXT NOT NULL,
  result_url TEXT NOT NULL,
  send_status TEXT NOT NULL DEFAULT 'pending',
  send_error TEXT,
  scrape_status TEXT NOT NULL DEFAULT 'pending',
  scrape_error TEXT,
  score NUMERIC,
  score_max NUMERIC DEFAULT 10,
  spf_pass BOOLEAN,
  dkim_pass BOOLEAN,
  dmarc_pass BOOLEAN,
  blacklisted BOOLEAN,
  raw_breakdown JSONB,
  scheduled_run BOOLEAN NOT NULL DEFAULT false,
  sent_at TIMESTAMPTZ,
  scraped_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_deliv_tests_user ON public.deliverability_tests(user_id, created_at DESC);
CREATE INDEX idx_deliv_tests_identity ON public.deliverability_tests(identity_id, created_at DESC);
CREATE INDEX idx_deliv_tests_pending_scrape ON public.deliverability_tests(scrape_status, sent_at)
  WHERE scrape_status = 'pending' AND sent_at IS NOT NULL;

ALTER TABLE public.deliverability_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own deliverability tests"
  ON public.deliverability_tests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own deliverability tests"
  ON public.deliverability_tests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own deliverability tests"
  ON public.deliverability_tests FOR UPDATE
  USING (auth.uid() = user_id);

CREATE TABLE public.deliverability_test_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  identity_id UUID NOT NULL REFERENCES public.email_identities(id) ON DELETE CASCADE,
  cadence TEXT NOT NULL DEFAULT 'weekly',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_run_at TIMESTAMPTZ,
  next_run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(identity_id)
);

CREATE INDEX idx_deliv_sched_due ON public.deliverability_test_schedules(next_run_at)
  WHERE is_active = true;

ALTER TABLE public.deliverability_test_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own deliverability schedules"
  ON public.deliverability_test_schedules FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_deliv_tests_updated_at
  BEFORE UPDATE ON public.deliverability_tests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deliv_sched_updated_at
  BEFORE UPDATE ON public.deliverability_test_schedules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
