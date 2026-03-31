import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isDesktopApp } from "@/lib/desktop-bridge";
import LandingPage from "@/pages/LandingPage";

/**
 * On desktop (Tauri), skip the landing page entirely:
 * - Authenticated → Dashboard
 * - Unauthenticated → Auth page
 * On web, show the normal landing page.
 */
export default function DesktopRedirect() {
  // Subdomain routing: greatestgift.glassai.dev → /tribute/team-nancy
  const host = window.location.hostname;
  if (host.startsWith("greatestgift.") || host === "greatestgift.glassai.dev") {
    return <Navigate to="/tribute/team-nancy" replace />;
  }

  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <span className="text-2xl font-bold text-primary">G</span>
          </div>
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading Glass AI…</p>
        </div>
      </div>
    );
  }

  // Authenticated users go straight to dashboard (web + desktop)
  if (user) return <Navigate to="/dashboard" replace />;

  // Unauthenticated: desktop goes to auth, web shows landing
  if (isDesktopApp()) return <Navigate to="/auth" replace />;

  return <LandingPage />;
}
