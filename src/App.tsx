import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { BrandingProvider } from "@/contexts/BrandingContext";
import { useBranding } from "@/contexts/BrandingContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import { lazyWithRetry } from "@/lib/lazy-with-retry";
import PublicHome from "@/pages/PublicHome";

// Public marketing pages that should never require backend bootstrap
const DeckPage = lazy(() => import("@/pages/DeckPage"));
const DeckV2Page = lazy(() => import("@/pages/DeckV2Page"));
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const SupportPage = lazy(() => import("@/pages/SupportPage"));
const TributeSignupPage = lazy(() => import("@/pages/TributeSignupPage"));
const LandingPage = lazy(() => import("@/pages/LandingPage"));
const GlassMindDashboard = lazy(() => import("@/pages/GlassMindDashboard"));
const AuthPage = lazyWithRetry(() => import("@/pages/AuthPage"), "route:auth-page");
const ResetPasswordPage = lazyWithRetry(() => import("@/pages/ResetPasswordPage"), "route:reset-password-page");
const PublicBookingPage = lazyWithRetry(() => import("@/pages/PublicBookingPage"), "route:public-booking-page");
const SharedPageView = lazyWithRetry(() => import("@/pages/SharedPageView"), "route:shared-page-view");
const BrandedHome = lazyWithRetry(() => import("@/pages/BrandedHome"), "route:branded-home");
const AuthenticatedRoutes = lazyWithRetry(() => import("@/components/AuthenticatedRoutes"), "route:authenticated-routes");

const queryClient = new QueryClient();
const INTERNAL_HOST_PATTERNS = ["lovable.app", "lovableproject.com", "localhost", "127.0.0.1"];
const PRIMARY_PUBLIC_HOSTS = ["glassai.dev", "www.glassai.dev"];

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="animate-pulse text-muted-foreground text-sm">Loading…</div>
  </div>
);

const HomeRoute = () => {
  const { brand, loading } = useBranding();

  if (typeof window === "undefined") {
    return <PublicHome />;
  }

  const host = window.location.hostname;
  const isInternalHost = INTERNAL_HOST_PATTERNS.some((pattern) => host.includes(pattern));
  const isPrimaryPublicHost = PRIMARY_PUBLIC_HOSTS.includes(host);

  if (brand) {
    return <ErrorBoundary><BrandedHome /></ErrorBoundary>;
  }

  if (loading && !isInternalHost && !isPrimaryPublicHost) {
    return <PageLoader />;
  }

  return <PublicHome />;
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrandingProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomeRoute />} />
                  <Route path="/auth" element={<ErrorBoundary><AuthPage /></ErrorBoundary>} />
                  <Route path="/reset-password" element={<ErrorBoundary><ResetPasswordPage /></ErrorBoundary>} />
                  <Route path="/book/:slug" element={<ErrorBoundary><PublicBookingPage /></ErrorBoundary>} />
                  <Route path="/s/:slug" element={<ErrorBoundary><SharedPageView /></ErrorBoundary>} />
                  <Route path="/deck" element={<DeckPage />} />
                  <Route path="/deck-v2" element={<DeckV2Page />} />
                  <Route path="/privacy" element={<PrivacyPolicyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/tribute/team-nancy" element={<TributeSignupPage />} />
                  <Route path="/landing" element={<LandingPage />} />
                  <Route path="/glass-mind" element={<GlassMindDashboard />} />
                  <Route path="/b/:slug" element={<ErrorBoundary><BrandedHome /></ErrorBoundary>} />
                  <Route path="*" element={<AuthenticatedRoutes />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </BrandingProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
