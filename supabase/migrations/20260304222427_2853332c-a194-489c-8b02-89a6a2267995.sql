
CREATE OR REPLACE FUNCTION public.increment_trigger_count(p_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE browser_task_profiles
  SET trigger_count = trigger_count + 1,
      last_triggered_at = now()
  WHERE id = p_id;
END;
$$;
