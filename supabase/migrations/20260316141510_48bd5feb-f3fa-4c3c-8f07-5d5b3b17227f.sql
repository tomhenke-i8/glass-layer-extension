
-- Fix overly permissive insert policy on product_purchases
DROP POLICY "Service can create purchases" ON public.product_purchases;

-- Only allow inserts where the buyer is the authenticated user
CREATE POLICY "Buyers can create own purchases" ON public.product_purchases
  FOR INSERT TO authenticated
  WITH CHECK (buyer_user_id = auth.uid());

-- Allow anon purchases (guest checkout) - restricted to insert only
CREATE POLICY "Anon can create purchases" ON public.product_purchases
  FOR INSERT TO anon
  WITH CHECK (buyer_user_id IS NULL);
