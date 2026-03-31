import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  safeSessionStorageGet,
  safeSessionStorageRemove,
  safeSessionStorageSet,
} from "@/lib/browser-storage";

/**
 * Floating toggle (only visible to logged-in users) that lets you
 * preview the site as a new/unauthenticated visitor would see it.
 * Stores flag in sessionStorage so it survives navigation but not tab close.
 */
export default function PublicViewToggle() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [publicMode, setPublicMode] = useState(
    () => safeSessionStorageGet("glass_public_view") === "1"
  );

  // Don't render for unauthenticated users
  if (!user) return null;

  const toggle = () => {
    const next = !publicMode;
    setPublicMode(next);
    if (next) {
      safeSessionStorageSet("glass_public_view", "1");
      // Send them to root so they see the public landing
      navigate("/");
    } else {
      safeSessionStorageRemove("glass_public_view");
      navigate("/dashboard");
    }
  };

  return (
    <button
      onClick={toggle}
      className="fixed bottom-4 right-4 z-[9999] flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-lg transition-transform hover:scale-105"
      title={publicMode ? "Exit public view" : "Preview as new visitor"}
    >
      {publicMode ? (
        <>
          <EyeOff className="h-3.5 w-3.5" />
          Exit Public View
        </>
      ) : (
        <>
          <Eye className="h-3.5 w-3.5" />
          Public View
        </>
      )}
    </button>
  );
}
