
-- Sessions table for logging guided sessions
CREATE TABLE public.coaching_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  url TEXT NOT NULL,
  title TEXT,
  goal TEXT NOT NULL,
  steps_json JSONB DEFAULT '[]'::jsonb,
  completed_steps INTEGER DEFAULT 0,
  total_steps INTEGER DEFAULT 0,
  result TEXT DEFAULT 'in_progress',
  duration_seconds INTEGER,
  tags TEXT[] DEFAULT '{}'
);

-- Daily reports table
CREATE TABLE public.daily_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  report_date DATE NOT NULL,
  summary TEXT,
  suggested_automations JSONB DEFAULT '[]'::jsonb,
  suggested_tools JSONB DEFAULT '[]'::jsonb,
  session_count INTEGER DEFAULT 0,
  raw_report JSONB
);

-- Enable RLS but allow all for MVP (single user, no auth)
ALTER TABLE public.coaching_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;

-- Public access policies for MVP (single user)
CREATE POLICY "Allow all access to coaching_sessions" ON public.coaching_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to daily_reports" ON public.daily_reports FOR ALL USING (true) WITH CHECK (true);
