CREATE OR REPLACE FUNCTION public.increment_page_view(p_slug text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE shared_pages
  SET view_count = COALESCE(view_count, 0) + 1
  WHERE slug = p_slug AND is_public = true;
END;
$$;