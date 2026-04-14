import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface ClientBrand {
  client_name: string;
  client_slug: string;
  logo_url: string | null;
  favicon_url: string | null;
  color_primary: string | null;
  color_secondary: string | null;
  color_accent: string | null;
  color_background: string | null;
  color_text_primary: string | null;
  color_text_secondary: string | null;
  color_scheme: string | null;
  font_primary: string | null;
  font_heading: string | null;
  tagline: string | null;
  custom_domain: string | null;
  description: string | null;
}

interface BrandingContextValue {
  brand: ClientBrand | null;
  isWhiteLabel: boolean;
  loading: boolean;
}

const BrandingContext = createContext<BrandingContextValue>({
  brand: null,
  isWhiteLabel: false,
  loading: true,
});

export const useBranding = () => useContext(BrandingContext);

async function getSupabaseClient() {
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    return supabase;
  } catch (e) {
    console.warn("Supabase client init failed (env vars may be missing):", e);
    return null;
  }
}

/**
 * Detects if the current hostname matches a client_branding record
 * (via custom_domain or subdomain.glassai.dev) and provides brand context.
 */
export function BrandingProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<ClientBrand | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void detectBrand();
  }, []);

  async function detectBrand() {
    const host = window.location.hostname;
    const path = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    const brandParam = params.get("brand");
    const pathMatch = path.match(/^\/b\/([^/]+)\/?$/i);
    const pathBrand = pathMatch?.[1] ? decodeURIComponent(pathMatch[1]) : null;
    const requestedBrand = brandParam || pathBrand;

    // 1. Check for ?brand=slug or /b/slug (works on any domain)
    if (requestedBrand) {
      try {
        const supabase = await getSupabaseClient();
        if (!supabase) {
          setLoading(false);
          return;
        }
        const { data } = await supabase
          .from("client_branding")
          .select("*")
          .eq("client_slug", requestedBrand)
          .eq("is_active", true)
          .maybeSingle();

        if (data) {
          setBrand(data as ClientBrand);
          applyBrandTheme(data as ClientBrand);
        }
      } catch (e) {
        console.warn("Brand route/param detection failed:", e);
      } finally {
        setLoading(false);
      }
      return;
    }

    // 2. Skip hostname detection on internal/preview domains
    const isInternal = ["lovable.app", "lovableproject.com", "localhost", "127.0.0.1"]
      .some(p => host.includes(p));

    if (isInternal) {
      setLoading(false);
      return;
    }

    try {
      const supabase = await getSupabaseClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      let { data } = await supabase
        .from("client_branding")
        .select("*")
        .eq("custom_domain", host)
        .eq("is_active", true)
        .maybeSingle();

      // If no custom domain match, try subdomain match (e.g. innov8.glassai.dev)
      if (!data && host.endsWith(".glassai.dev")) {
        const subdomain = host.replace(".glassai.dev", "");
        const result = await supabase
          .from("client_branding")
          .select("*")
          .eq("subdomain", subdomain)
          .eq("is_active", true)
          .maybeSingle();
        data = result.data;
      }

      if (data) {
        setBrand(data as ClientBrand);
        applyBrandTheme(data as ClientBrand);
      }
    } catch (e) {
      console.warn("Branding detection failed:", e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <BrandingContext.Provider value={{ brand, isWhiteLabel: !!brand, loading }}>
      {children}
    </BrandingContext.Provider>
  );
}

/** Injects CSS custom properties from a brand record onto :root */
function applyBrandTheme(brand: ClientBrand) {
  const root = document.documentElement;

  if (brand.color_primary) {
    root.style.setProperty("--brand-primary", brand.color_primary);
  }
  if (brand.color_accent) {
    root.style.setProperty("--brand-accent", brand.color_accent);
  }
  if (brand.color_background) {
    root.style.setProperty("--brand-background", brand.color_background);
  }
  if (brand.color_text_primary) {
    root.style.setProperty("--brand-text", brand.color_text_primary);
  }

  // Update page title
  document.title = brand.client_name;

  // Update favicon if available
  if (brand.favicon_url) {
    const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement
      || document.createElement("link");
    link.rel = "icon";
    link.href = brand.favicon_url;
    document.head.appendChild(link);
  }
}
