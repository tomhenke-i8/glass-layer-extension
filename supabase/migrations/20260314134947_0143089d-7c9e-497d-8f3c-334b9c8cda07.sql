
-- BYOE email connections table
CREATE TABLE public.user_email_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  provider TEXT NOT NULL DEFAULT 'smtp',
  label TEXT NOT NULL DEFAULT 'My Email',
  email_address TEXT NOT NULL,
  smtp_host TEXT,
  smtp_port INTEGER DEFAULT 587,
  smtp_username TEXT,
  smtp_password_encrypted TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  last_verified_at TIMESTAMP WITH TIME ZONE,
  last_send_at TIMESTAMP WITH TIME ZONE,
  total_sends INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.user_email_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON public.user_email_connections
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "insert_own" ON public.user_email_connections
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "update_own" ON public.user_email_connections
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "delete_own" ON public.user_email_connections
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_user_email_connections_updated_at
  BEFORE UPDATE ON public.user_email_connections
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
