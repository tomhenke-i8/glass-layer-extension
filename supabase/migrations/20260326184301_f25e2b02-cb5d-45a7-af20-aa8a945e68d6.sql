
-- Email sync config: multi-provider account connections
CREATE TABLE public.email_sync_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'microsoft')),
  email_address TEXT NOT NULL,
  display_name TEXT,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[] DEFAULT '{}',
  sync_status TEXT NOT NULL DEFAULT 'connected',
  last_sync_at TIMESTAMPTZ,
  last_history_id TEXT,
  sync_cursor TEXT,
  error_message TEXT,
  is_default_send BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, email_address)
);

ALTER TABLE public.email_sync_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own email configs"
  ON public.email_sync_config FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add sync_config_id to existing email_triage
ALTER TABLE public.email_triage
  ADD COLUMN IF NOT EXISTS sync_config_id UUID REFERENCES public.email_sync_config(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS thread_id TEXT,
  ADD COLUMN IF NOT EXISTS suggested_action TEXT;

-- Calendar events: unified cross-provider
CREATE TABLE public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sync_config_id UUID REFERENCES public.email_sync_config(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  title TEXT,
  description TEXT,
  location TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  all_day BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'confirmed',
  organizer_email TEXT,
  attendees JSONB DEFAULT '[]',
  meeting_url TEXT,
  provider TEXT NOT NULL,
  raw_data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, external_id, provider)
);

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own calendar events"
  ON public.calendar_events FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_email_sync_config_user ON public.email_sync_config(user_id);
CREATE INDEX idx_calendar_events_user_time ON public.calendar_events(user_id, start_time);

-- Updated_at triggers
CREATE TRIGGER update_email_sync_config_updated_at
  BEFORE UPDATE ON public.email_sync_config
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calendar_events_updated_at
  BEFORE UPDATE ON public.calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
