import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { safeSessionStorageGet, safeSessionStorageRemove } from "@/lib/browser-storage";

const OAUTH_RECOVERY_KEY = "glassai_oauth_recovery";

function getRecoveryMsRemaining() {
  const recoveryUntil = Number(safeSessionStorageGet(OAUTH_RECOVERY_KEY));
  if (!Number.isFinite(recoveryUntil)) return 0;
  return Math.max(0, recoveryUntil - Date.now());
}

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [holdingForRecovery, setHoldingForRecovery] = useState(() => getRecoveryMsRemaining() > 0);

  useEffect(() => {
    if (user) {
      safeSessionStorageRemove(OAUTH_RECOVERY_KEY);
      setHoldingForRecovery(false);
      return;
    }

    if (loading) return;

    const remainingMs = getRecoveryMsRemaining();
    if (remainingMs <= 0) {
      safeSessionStorageRemove(OAUTH_RECOVERY_KEY);
      setHoldingForRecovery(false);
      return;
    }

    setHoldingForRecovery(true);
    const timer = window.setTimeout(() => {
      safeSessionStorageRemove(OAUTH_RECOVERY_KEY);
      setHoldingForRecovery(false);
    }, remainingMs);

    return () => window.clearTimeout(timer);
  }, [loading, user]);

  if (loading || holdingForRecovery) {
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
