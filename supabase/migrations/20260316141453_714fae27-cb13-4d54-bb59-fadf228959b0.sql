
-- Product listings: sellable reports/services created by sellers
CREATE TABLE public.product_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  product_type TEXT NOT NULL DEFAULT 'report' CHECK (product_type IN ('report', 'audit', 'monitor', 'custom')),
  
  -- Pricing
  price_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  recurring_interval TEXT CHECK (recurring_interval IN ('monthly', 'quarterly', 'yearly')),
  
  -- Source content
  source_shared_page_id UUID,
  source_report_id UUID,
  
  -- Masking config: which sections to show vs blur
  masking_config JSONB NOT NULL DEFAULT '{"visible_percent": 40, "blur_sections": [], "teaser_text": "Unlock the full report"}',
  
  -- Status
  is_active BOOLEAN NOT NULL DEFAULT true,
  stripe_price_id TEXT,
  stripe_product_id TEXT,
  
  -- Stats
  view_count INTEGER NOT NULL DEFAULT 0,
  purchase_count INTEGER NOT NULL DEFAULT 0,
  
  -- Metadata
  category TEXT,
  tags TEXT[] DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Purchases: tracks who bought what, commissions
CREATE TABLE public.product_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.product_listings(id) ON DELETE CASCADE,
  buyer_email TEXT NOT NULL,
  buyer_user_id UUID REFERENCES auth.users(id),
  seller_id UUID NOT NULL REFERENCES auth.users(id),
  
  -- Payment
  amount_cents INTEGER NOT NULL,
  platform_fee_cents INTEGER NOT NULL DEFAULT 0,
  seller_earning_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  stripe_payment_id TEXT,
  stripe_subscription_id TEXT,
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'refunded', 'cancelled')),
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  
  -- Referral tracking
  referral_source TEXT,
  buyer_account_created BOOLEAN NOT NULL DEFAULT false,
  
  -- Delivered content
  unlocked_page_id UUID,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_product_listings_seller ON public.product_listings(seller_id);
CREATE INDEX idx_product_listings_active ON public.product_listings(is_active) WHERE is_active = true;
CREATE INDEX idx_product_purchases_listing ON public.product_purchases(listing_id);
CREATE INDEX idx_product_purchases_buyer ON public.product_purchases(buyer_user_id);
CREATE INDEX idx_product_purchases_seller ON public.product_purchases(seller_id);

-- RLS
ALTER TABLE public.product_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_purchases ENABLE ROW LEVEL SECURITY;

-- Sellers can manage their own listings
CREATE POLICY "Sellers manage own listings" ON public.product_listings
  FOR ALL TO authenticated
  USING (seller_id = auth.uid())
  WITH CHECK (seller_id = auth.uid());

-- Public can view active listings (for storefront pages)
CREATE POLICY "Public can view active listings" ON public.product_listings
  FOR SELECT TO anon
  USING (is_active = true);

-- Sellers see purchases of their products
CREATE POLICY "Sellers see their sales" ON public.product_purchases
  FOR SELECT TO authenticated
  USING (seller_id = auth.uid());

-- Buyers see their own purchases
CREATE POLICY "Buyers see own purchases" ON public.product_purchases
  FOR SELECT TO authenticated
  USING (buyer_user_id = auth.uid());

-- Service role can insert purchases (from checkout edge function)
CREATE POLICY "Service can create purchases" ON public.product_purchases
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Updated_at triggers
CREATE TRIGGER update_product_listings_updated_at
  BEFORE UPDATE ON public.product_listings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_purchases_updated_at
  BEFORE UPDATE ON public.product_purchases
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
