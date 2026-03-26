
-- Store OAuth tokens for Microsoft Graph email reading
CREATE TABLE public.outlook_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email_address TEXT NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  last_sync_at TIMESTAMPTZ,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, email_address)
);

ALTER TABLE public.outlook_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own outlook connections"
  ON public.outlook_connections FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Store AI-triaged email summaries
CREATE TABLE public.email_triage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  outlook_connection_id UUID REFERENCES public.outlook_connections(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL,
  subject TEXT,
  sender_name TEXT,
  sender_email TEXT,
  received_at TIMESTAMPTZ,
  priority TEXT NOT NULL DEFAULT 'low',
  category TEXT,
  ai_summary TEXT,
  action_required BOOLEAN NOT NULL DEFAULT false,
  is_read BOOLEAN NOT NULL DEFAULT false,
  is_dismissed BOOLEAN NOT NULL DEFAULT false,
  raw_snippet TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, message_id)
);

ALTER TABLE public.email_triage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own email triage"
  ON public.email_triage FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_email_triage_user_priority ON public.email_triage(user_id, priority, is_dismissed);
CREATE INDEX idx_email_triage_received ON public.email_triage(user_id, received_at DESC);
