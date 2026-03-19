
CREATE TABLE public.tribute_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tribute_slug TEXT NOT NULL DEFAULT 'team-nancy',
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_at TIMESTAMPTZ,
  notes TEXT
);

ALTER TABLE public.tribute_participants ENABLE ROW LEVEL SECURITY;

-- Public insert (anyone can sign up)
CREATE POLICY "Anyone can sign up as a tribute participant"
  ON public.tribute_participants FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only authenticated users (admin) can read
CREATE POLICY "Authenticated users can read tribute participants"
  ON public.tribute_participants FOR SELECT
  TO authenticated
  USING (true);

-- Only authenticated users can update (for marking invited)
CREATE POLICY "Authenticated users can update tribute participants"
  ON public.tribute_participants FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);
