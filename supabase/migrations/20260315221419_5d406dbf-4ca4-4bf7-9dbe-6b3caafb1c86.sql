
-- Task submissions: users submit corrections or new tasks for review
CREATE TABLE public.task_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  submission_type text NOT NULL DEFAULT 'correction', -- 'correction', 'new_task', 'improvement'
  original_task_id text, -- reference to the template task ID if correcting
  title text NOT NULL,
  description text,
  task_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  category text NOT NULL DEFAULT 'uncategorized',
  tags text[] DEFAULT '{}'::text[],
  review_status text NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'published'
  reviewer_notes text,
  reviewed_at timestamptz,
  reviewed_by uuid,
  pricing_type text NOT NULL DEFAULT 'free', -- 'free', 'paid'
  price_cents integer DEFAULT 0,
  source_workflow_id uuid REFERENCES public.agent_workflows(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.task_submissions ENABLE ROW LEVEL SECURITY;

-- Users can insert their own submissions
CREATE POLICY "insert_own" ON public.task_submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
-- Users can see their own submissions
CREATE POLICY "select_own" ON public.task_submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);
-- Users can update their own pending submissions
CREATE POLICY "update_own_pending" ON public.task_submissions FOR UPDATE TO authenticated USING (auth.uid() = user_id AND review_status = 'pending');
-- Users can delete their own pending submissions
CREATE POLICY "delete_own_pending" ON public.task_submissions FOR DELETE TO authenticated USING (auth.uid() = user_id AND review_status = 'pending');

-- Chat sentiment log: real-time sentiment captured during chat
CREATE TABLE public.chat_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  signal_type text NOT NULL DEFAULT 'sentiment', -- 'sentiment', 'feature_request', 'support_request', 'bug_report'
  signal_value text NOT NULL, -- 'positive', 'negative', or the extracted text
  source_message text,
  confidence numeric DEFAULT 0.8,
  metadata jsonb DEFAULT '{}'::jsonb,
  actioned boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_signals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "insert_own" ON public.chat_signals FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "select_own" ON public.chat_signals FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Enable realtime on chat_signals for live admin dashboard
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_signals;
ALTER PUBLICATION supabase_realtime ADD TABLE public.task_submissions;
