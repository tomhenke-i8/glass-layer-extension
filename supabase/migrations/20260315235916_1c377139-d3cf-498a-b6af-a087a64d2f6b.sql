CREATE TABLE public.task_audit_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL,
  task_source text NOT NULL DEFAULT 'consumer',
  task_label text NOT NULL,
  task_category text,
  input_prompt text NOT NULL,
  input_steps text[],
  output_response text,
  alignment_score numeric,
  alignment_notes text,
  status text NOT NULL DEFAULT 'pending',
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.task_audit_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_audits" ON public.task_audit_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_service" ON public.task_audit_results FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_service" ON public.task_audit_results FOR UPDATE TO authenticated USING (true);