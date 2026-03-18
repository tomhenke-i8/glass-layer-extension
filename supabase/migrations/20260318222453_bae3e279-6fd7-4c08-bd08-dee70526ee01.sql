
-- Client branding table for per-client white-label
CREATE TABLE public.client_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_slug TEXT NOT NULL,
  
  -- Branding assets
  logo_url TEXT,
  favicon_url TEXT,
  og_image_url TEXT,
  
  -- Colors (stored as hex for flexibility)
  color_primary TEXT,
  color_secondary TEXT,
  color_accent TEXT,
  color_background TEXT,
  color_text_primary TEXT,
  color_text_secondary TEXT,
  color_scheme TEXT DEFAULT 'light',
  
  -- Typography
  font_primary TEXT,
  font_heading TEXT,
  font_code TEXT,
  
  -- Brand identity
  tagline TEXT,
  description TEXT,
  
  -- Subdomain config
  subdomain TEXT,
  subdomain_format TEXT DEFAULT 'client_only',
  agency_name TEXT,
  custom_domain TEXT,
  
  -- Source tracking
  source TEXT DEFAULT 'manual',
  scraped_from_url TEXT,
  last_scraped_at TIMESTAMPTZ,
  
  -- Meta
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  UNIQUE(user_id, client_slug)
);

-- RLS
ALTER TABLE public.client_branding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own client branding"
  ON public.client_branding
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Updated_at trigger
CREATE TRIGGER update_client_branding_updated_at
  BEFORE UPDATE ON public.client_branding
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
