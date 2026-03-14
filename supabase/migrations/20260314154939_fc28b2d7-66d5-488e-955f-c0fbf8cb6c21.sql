-- Engagement streaks table
CREATE TABLE public.engagement_streaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date NOT NULL DEFAULT CURRENT_DATE,
  streak_started_at date NOT NULL DEFAULT CURRENT_DATE,
  total_active_days integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.engagement_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own streaks" ON public.engagement_streaks
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own streaks" ON public.engagement_streaks
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own streaks" ON public.engagement_streaks
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Nudge notifications table
CREATE TABLE public.nudge_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nudge_type text NOT NULL DEFAULT 're_engagement',
  title text NOT NULL,
  body text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  sent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.nudge_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own nudges" ON public.nudge_notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own nudges" ON public.nudge_notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_engagement_streaks_updated_at
  BEFORE UPDATE ON public.engagement_streaks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();