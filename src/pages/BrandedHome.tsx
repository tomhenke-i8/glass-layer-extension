import { useBranding } from "@/contexts/BrandingContext";
import { useLocation, useParams } from "react-router-dom";
import PublicHome from "@/pages/PublicHome";
import InsuranceHome from "@/pages/InsuranceHome";

/**
 * Route wrapper that renders the appropriate branded home page
 * based on the detected brand slug from BrandingContext.
 */
export default function BrandedHome() {
  const { brand, loading } = useBranding();
  const { slug } = useParams();
  const location = useLocation();

  const queryBrand = new URLSearchParams(location.search).get("brand");
  const requestedBrand = (slug || queryBrand || "").toLowerCase();
  const activeBrandSlug = brand?.client_slug?.toLowerCase();

  // Render InsuranceHome immediately for innov8 — don't wait for branding context
  // This ensures the page works even if Supabase env vars are missing (published site)
  if (requestedBrand === "innov8" || activeBrandSlug === "innov8") {
    return <InsuranceHome />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
      </div>
    );
  }

  // Default: generic Glass AI public home
  return <PublicHome />;
}
