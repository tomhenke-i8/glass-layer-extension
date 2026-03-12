
ALTER TABLE public.campaign_contacts 
  ADD COLUMN IF NOT EXISTS lead_status text NOT NULL DEFAULT 'preview',
  ADD COLUMN IF NOT EXISTS cooled_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS re_engage_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS campaign_attempt integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS autonomy_mode text NOT NULL DEFAULT 'guardian',
  ADD COLUMN IF NOT EXISTS reply_classification text,
  ADD COLUMN IF NOT EXISTS last_reply_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS nurture_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS meeting_booked_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS instantly_lead_id text;

ALTER TABLE public.email_campaigns
  ADD COLUMN IF NOT EXISTS autonomy_mode text NOT NULL DEFAULT 'guardian',
  ADD COLUMN IF NOT EXISTS campaign_type text NOT NULL DEFAULT 'outbound',
  ADD COLUMN IF NOT EXISTS lead_source text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS re_engagement_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS re_engage_months integer NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS total_leads integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS leads_cooled integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS leads_booked integer NOT NULL DEFAULT 0;
