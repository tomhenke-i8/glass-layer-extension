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

  const shouldShowInsuranceHome = activeBrandSlug === "innov8" || requestedBrand === "innov8";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
      </div>
    );
  }

  // Route to insurance-specific view for innov8 brand
  if (shouldShowInsuranceHome) {
    return <InsuranceHome />;
  }

  // Default: generic Glass AI public home
  return <PublicHome />;
}
