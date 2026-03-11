
CREATE OR REPLACE FUNCTION public.increment_votes(p_request_id uuid, p_delta integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE feature_requests
  SET votes = GREATEST(0, votes + p_delta)
  WHERE id = p_request_id;
END;
$$;
