
-- Appointments table
CREATE TABLE public.wellness_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  appointment_type TEXT NOT NULL DEFAULT 'general',
  scheduled_at TIMESTAMPTZ NOT NULL,
  location TEXT,
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own appointments" ON public.wellness_appointments FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Family updates (CaringBridge-style)
CREATE TABLE public.wellness_family_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  body TEXT NOT NULL,
  mood TEXT,
  body_snapshot JSONB,
  visibility TEXT NOT NULL DEFAULT 'family',
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_family_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own updates" ON public.wellness_family_updates FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Public read via share token" ON public.wellness_family_updates FOR SELECT USING (visibility IN ('family', 'public'));

-- Family comments on updates
CREATE TABLE public.wellness_family_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  update_id UUID NOT NULL REFERENCES public.wellness_family_updates(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_email TEXT,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_family_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can add comments" ON public.wellness_family_comments FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can read comments" ON public.wellness_family_comments FOR SELECT USING (true);

-- Support calendar (meal train / care signups)
CREATE TABLE public.wellness_support_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  supporter_name TEXT NOT NULL,
  supporter_email TEXT,
  supporter_phone TEXT,
  description TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  share_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_support_calendar ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own calendar" ON public.wellness_support_calendar FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can sign up via share" ON public.wellness_support_calendar FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can read calendar" ON public.wellness_support_calendar FOR SELECT USING (true);

-- Labs/Records uploads
CREATE TABLE public.wellness_labs_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  description TEXT,
  lab_date DATE,
  key_values JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_labs_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own labs" ON public.wellness_labs_uploads FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Wellness contacts (doctors, care team)
CREATE TABLE public.wellness_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT,
  phone TEXT,
  email TEXT,
  organization TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own contacts" ON public.wellness_contacts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Add a journey_type field to wellness_people for topic flexibility
ALTER TABLE public.wellness_people ADD COLUMN IF NOT EXISTS journey_type TEXT DEFAULT 'health';
ALTER TABLE public.wellness_people ADD COLUMN IF NOT EXISTS share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex');

-- Storage bucket for lab uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('wellness-labs', 'wellness-labs', false) ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "Users upload own labs" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'wellness-labs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users read own labs" ON storage.objects FOR SELECT USING (bucket_id = 'wellness-labs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users delete own labs" ON storage.objects FOR DELETE USING (bucket_id = 'wellness-labs' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Enable realtime for family updates and comments
ALTER PUBLICATION supabase_realtime ADD TABLE public.wellness_family_updates;
ALTER PUBLICATION supabase_realtime ADD TABLE public.wellness_family_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.wellness_support_calendar;
