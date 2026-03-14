-- Force remove all user-write policies on subscriptions
DO $$ 
DECLARE pol RECORD;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'subscriptions' AND schemaname = 'public' AND policyname IN ('insert_own','update_own') LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.subscriptions', pol.policyname);
  END LOOP;
  FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'task_trust_scores' AND schemaname = 'public' AND policyname = 'update_own' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.task_trust_scores', pol.policyname);
  END LOOP;
END $$;

-- Also fix bookings anon insert to auto-set user_id from booking page owner
DROP POLICY IF EXISTS "insert_public_validated" ON public.bookings;

CREATE OR REPLACE FUNCTION public.set_booking_user_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF NEW.booking_page_id IS NOT NULL THEN
    SELECT user_id INTO NEW.user_id FROM booking_pages WHERE id = NEW.booking_page_id AND is_active = true;
    IF NEW.user_id IS NULL THEN
      RAISE EXCEPTION 'Invalid or inactive booking page';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_booking_user_id ON public.bookings;
CREATE TRIGGER trg_set_booking_user_id
  BEFORE INSERT ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_booking_user_id();

CREATE POLICY "insert_public_validated" ON public.bookings
  FOR INSERT TO anon
  WITH CHECK (
    booking_page_id IS NOT NULL
    AND EXISTS (SELECT 1 FROM booking_pages bp WHERE bp.id = booking_page_id AND bp.is_active = true)
  );