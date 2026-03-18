-- Doctor visit questions and notes
CREATE TABLE public.wellness_doctor_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  person_id UUID NOT NULL REFERENCES public.wellness_people(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL DEFAULT 'question', -- 'question', 'note', 'recording'
  content TEXT NOT NULL DEFAULT '',
  is_answered BOOLEAN NOT NULL DEFAULT false,
  answer_notes TEXT,
  appointment_id UUID REFERENCES public.wellness_appointments(id) ON DELETE SET NULL,
  recording_url TEXT,
  recording_duration_seconds INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wellness_doctor_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own doctor items"
  ON public.wellness_doctor_items
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TRIGGER update_wellness_doctor_items_updated_at
  BEFORE UPDATE ON public.wellness_doctor_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();