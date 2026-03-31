
CREATE TABLE public.launch_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  priority text NOT NULL DEFAULT 'medium',
  is_done boolean NOT NULL DEFAULT false,
  done_at timestamp with time zone,
  notes text,
  source text DEFAULT 'manual',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.launch_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own" ON public.launch_tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own" ON public.launch_tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own" ON public.launch_tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "delete_own" ON public.launch_tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_launch_tasks_updated_at
  BEFORE UPDATE ON public.launch_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
