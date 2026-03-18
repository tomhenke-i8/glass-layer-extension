
-- Wellness micro-app tables (ported from PillPal)

-- People being tracked (e.g., "Nancy", "Tom") — owned by the logged-in user
CREATE TABLE public.wellness_people (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Medications per person
CREATE TABLE public.wellness_medications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  person_id UUID REFERENCES public.wellness_people(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  hours_between_doses NUMERIC NOT NULL DEFAULT 6,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Dose logs
CREATE TABLE public.wellness_dose_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  medication_id UUID REFERENCES public.wellness_medications(id) ON DELETE CASCADE NOT NULL,
  person_id UUID REFERENCES public.wellness_people(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  taken_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  logged_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Journal entries
CREATE TABLE public.wellness_journal_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  person_id UUID REFERENCES public.wellness_people(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  mood TEXT NOT NULL,
  body TEXT DEFAULT '',
  modifiers TEXT[] DEFAULT '{}',
  body_parts TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.wellness_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_dose_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_journal_entries ENABLE ROW LEVEL SECURITY;

-- RLS policies: users can only access their own data
CREATE POLICY "Users manage own wellness people" ON public.wellness_people FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own medications" ON public.wellness_medications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own dose logs" ON public.wellness_dose_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users manage own journal entries" ON public.wellness_journal_entries FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Enable realtime for dose logs (live countdown updates across devices)
ALTER PUBLICATION supabase_realtime ADD TABLE public.wellness_dose_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.wellness_medications;
