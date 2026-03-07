
CREATE TABLE public.tour_definitions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_slug text NOT NULL,
  tour_key text NOT NULL DEFAULT 'default',
  title text NOT NULL,
  description text,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  branding jsonb NOT NULL DEFAULT '{}'::jsonb,
  trigger_selector text,
  trigger_type text NOT NULL DEFAULT 'button',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(project_slug, tour_key)
);

ALTER TABLE public.tour_definitions ENABLE ROW LEVEL SECURITY;

-- Public read access for active tours (widget needs unauthenticated access)
CREATE POLICY "Anyone can read active tours"
  ON public.tour_definitions FOR SELECT
  USING (is_active = true);

-- Only service role can manage tours (via edge function or admin)
CREATE POLICY "Service role can manage tours"
  ON public.tour_definitions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Analytics table for tracking widget interactions
CREATE TABLE public.widget_analytics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_slug text NOT NULL,
  tour_key text,
  event_type text NOT NULL DEFAULT 'view',
  step_index integer,
  session_id text,
  page_url text,
  user_agent text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.widget_analytics ENABLE ROW LEVEL SECURITY;

-- Widget analytics are inserted anonymously, read by service role
CREATE POLICY "Anyone can insert widget analytics"
  ON public.widget_analytics FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can read widget analytics"
  ON public.widget_analytics FOR SELECT
  TO service_role
  USING (true);
