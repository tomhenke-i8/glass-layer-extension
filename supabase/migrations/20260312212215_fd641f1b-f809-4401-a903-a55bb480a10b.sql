
-- Booking pages (user's scheduling config)
CREATE TABLE public.booking_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT 'Book a Call',
  slug TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  buffer_minutes INTEGER NOT NULL DEFAULT 15,
  is_active BOOLEAN NOT NULL DEFAULT true,
  auto_create_deal BOOLEAN NOT NULL DEFAULT true,
  email_reminders_enabled BOOLEAN NOT NULL DEFAULT true,
  embed_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(slug)
);

-- Booking availability slots
CREATE TABLE public.booking_availability (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_page_id UUID NOT NULL REFERENCES public.booking_pages(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL,
  start_time TIME NOT NULL DEFAULT '09:00',
  end_time TIME NOT NULL DEFAULT '17:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bookings (actual scheduled meetings)
CREATE TABLE public.bookings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_page_id UUID REFERENCES public.booking_pages(id),
  user_id UUID NOT NULL,
  client_name TEXT NOT NULL,
  client_email TEXT NOT NULL,
  client_phone TEXT,
  client_company TEXT,
  scheduled_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  meeting_url TEXT,
  meeting_provider TEXT,
  campaign_contact_id UUID REFERENCES public.campaign_contacts(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Meeting recordings and AI summaries
CREATE TABLE public.meeting_recordings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  recording_url TEXT,
  transcript TEXT,
  ai_summary TEXT,
  action_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  key_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  sentiment TEXT,
  follow_up_drafted BOOLEAN NOT NULL DEFAULT false,
  follow_up_sent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS policies
ALTER TABLE public.booking_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meeting_recordings ENABLE ROW LEVEL SECURITY;

-- booking_pages: owner CRUD
CREATE POLICY "select_own" ON public.booking_pages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.booking_pages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.booking_pages FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.booking_pages FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- booking_pages: public read for active pages (for the public booking URL)
CREATE POLICY "select_active_public" ON public.booking_pages FOR SELECT TO anon USING (is_active = true);

-- booking_availability: owner can manage, public can read for active pages
CREATE POLICY "select_own" ON public.booking_availability FOR SELECT TO authenticated USING (booking_page_id IN (SELECT id FROM public.booking_pages WHERE user_id = auth.uid()));
CREATE POLICY "insert_own" ON public.booking_availability FOR INSERT TO authenticated WITH CHECK (booking_page_id IN (SELECT id FROM public.booking_pages WHERE user_id = auth.uid()));
CREATE POLICY "update_own" ON public.booking_availability FOR UPDATE TO authenticated USING (booking_page_id IN (SELECT id FROM public.booking_pages WHERE user_id = auth.uid()));
CREATE POLICY "delete_own" ON public.booking_availability FOR DELETE TO authenticated USING (booking_page_id IN (SELECT id FROM public.booking_pages WHERE user_id = auth.uid()));
CREATE POLICY "select_public" ON public.booking_availability FOR SELECT TO anon USING (true);

-- bookings: owner can manage, anyone can insert (public booking form)
CREATE POLICY "select_own" ON public.bookings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_public" ON public.bookings FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "insert_own" ON public.bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.bookings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.bookings FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- meeting_recordings: owner only
CREATE POLICY "select_own" ON public.meeting_recordings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.meeting_recordings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.meeting_recordings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.meeting_recordings FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Updated_at triggers
CREATE TRIGGER update_booking_pages_updated_at BEFORE UPDATE ON public.booking_pages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_meeting_recordings_updated_at BEFORE UPDATE ON public.meeting_recordings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
