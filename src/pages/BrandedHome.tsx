import { useBranding } from "@/contexts/BrandingContext";
import PublicHome from "@/pages/PublicHome";
import InsuranceHome from "@/pages/InsuranceHome";

/**
 * Route wrapper that renders the appropriate branded home page
 * based on the detected brand slug from BrandingContext.
 */
export default function BrandedHome() {
  const { brand, loading } = useBranding();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
      </div>
    );
  }

  // Route to insurance-specific view for innov8 brand
  if (brand?.client_slug === "innov8") {
    return <InsuranceHome />;
  }

  // Default: generic Glass AI public home
  return <PublicHome />;
}
