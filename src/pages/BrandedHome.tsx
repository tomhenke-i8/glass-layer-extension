import { Suspense } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import { AuthProvider } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import { lazyWithRetry } from "@/lib/lazy-with-retry";
import { useLocation, useParams } from "react-router-dom";
import PublicHome from "@/pages/PublicHome";

const InsuranceHome = lazyWithRetry(() => import("@/pages/InsuranceHome"), "route:insurance-home");

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
    </div>
  );
}

function BrandedFallback({ slug }: { slug: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div>
        <h1 className="text-xl font-semibold text-foreground">This workspace needs a fresh reload</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          We hit a rendering issue while opening this branded page. Reload to fetch the latest files.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Reload page
        </button>
        <a
          href={`/b/${encodeURIComponent(slug || "innov8")}`}
          className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground"
        >
          Retry route
        </a>
      </div>
    </div>
  );
}

/**
 * Route wrapper that renders the appropriate branded home page
 * based on the detected brand slug from BrandingContext.
 *
 * Key fix: wraps InsuranceHome in AuthProvider + ErrorBoundary so
 * broker components that call useAuth() don't crash the whole page,
 * and stale-chunk / navigation failures show a reload prompt instead
 * of a black screen.
 */
export default function BrandedHome() {
  const { brand, loading } = useBranding();
  const { slug } = useParams();
  const location = useLocation();

  const queryBrand = new URLSearchParams(location.search).get("brand");
  const requestedBrand = (slug || queryBrand || "").toLowerCase();
  const activeBrandSlug = brand?.client_slug?.toLowerCase();
  const resolvedSlug = requestedBrand || activeBrandSlug || "innov8";

  if (loading) {
    return <PageLoader />;
  }

  if (requestedBrand === "innov8" || activeBrandSlug === "innov8") {
    return (
      <ErrorBoundary fallback={<BrandedFallback slug={resolvedSlug} />}>
        <Suspense fallback={<PageLoader />}>
          <AuthProvider>
            <InsuranceHome />
          </AuthProvider>
        </Suspense>
      </ErrorBoundary>
    );
  }

  // Default: generic Glass AI public home
  return <PublicHome />;
}
