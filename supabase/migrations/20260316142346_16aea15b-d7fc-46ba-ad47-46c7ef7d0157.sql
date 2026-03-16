
-- Referral tracking: when a buyer converts to a paid subscriber, the original seller earns commission
CREATE TABLE public.referral_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  purchase_id UUID REFERENCES public.product_purchases(id),
  
  -- Commission details
  commission_rate NUMERIC NOT NULL DEFAULT 0.10,
  commission_cents INTEGER NOT NULL DEFAULT 0,
  source_event TEXT NOT NULL DEFAULT 'subscription',
  
  -- Time-bounded (12 months)
  eligible_until TIMESTAMPTZ NOT NULL,
  
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired')),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Sellers see own commissions" ON public.referral_commissions
  FOR SELECT TO authenticated
  USING (seller_id = auth.uid());

CREATE INDEX idx_referral_commissions_seller ON public.referral_commissions(seller_id);
CREATE INDEX idx_referral_commissions_buyer ON public.referral_commissions(buyer_user_id);
