import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { safeSessionStorageGet, safeSessionStorageRemove } from "@/lib/browser-storage";

const OAUTH_RECOVERY_KEY = "glassai_oauth_recovery";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, hydrated } = useAuth();

  useEffect(() => {
    if (user) {
      safeSessionStorageRemove(OAUTH_RECOVERY_KEY);
    }
  }, [user]);

  if (loading || !hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (safeSessionStorageGet(OAUTH_RECOVERY_KEY) && !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  // Public view mode — logged in but previewing as visitor
  if (safeSessionStorageGet("glass_public_view") === "1") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
