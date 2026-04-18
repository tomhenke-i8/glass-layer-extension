import { useState } from "react";
import { Eye, EyeOff, Briefcase } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  safeSessionStorageGet,
  safeSessionStorageRemove,
  safeSessionStorageSet,
} from "@/lib/browser-storage";

/**
 * Floating view-mode switcher for authenticated users.
 *
 * Three modes:
 *  - default: normal authenticated app view
 *  - public:  preview as an unauthenticated visitor (lands on /)
 *  - broker:  dogfood the white-labeled broker portal (lands on /b/innov8)
 *
 * Mode persists in sessionStorage (survives navigation, not tab close).
 */
type ViewMode = "default" | "public" | "broker";

const STORAGE_KEY = "glass_view_mode";
const BROKER_PREVIEW_PATH = "/b/innov8";
// Legacy key kept for back-compat; cleared on first mount.
const LEGACY_PUBLIC_KEY = "glass_public_view";

function readMode(): ViewMode {
  const v = safeSessionStorageGet(STORAGE_KEY);
  if (v === "public" || v === "broker") return v;
  if (safeSessionStorageGet(LEGACY_PUBLIC_KEY) === "1") {
    safeSessionStorageSet(STORAGE_KEY, "public");
    safeSessionStorageRemove(LEGACY_PUBLIC_KEY);
    return "public";
  }
  return "default";
}

export default function PublicViewToggle() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<ViewMode>(() => readMode());

  if (!user) return null;

  const setView = (next: ViewMode) => {
    setMode(next);
    if (next === "default") {
      safeSessionStorageRemove(STORAGE_KEY);
      navigate("/dashboard");
    } else {
      safeSessionStorageSet(STORAGE_KEY, next);
      navigate(next === "broker" ? BROKER_PREVIEW_PATH : "/");
    }
  };

  const btn = (target: ViewMode, icon: React.ReactNode, label: string) => (
    <button
      key={target}
      onClick={() => setView(target)}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
        mode === target
          ? "bg-primary text-primary-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      }`}
      title={label}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex items-center gap-1 rounded-full bg-card/95 backdrop-blur border border-border shadow-lg p-1">
      {btn("default", <EyeOff className="h-3.5 w-3.5" />, "App")}
      {btn("public", <Eye className="h-3.5 w-3.5" />, "Public")}
      {btn("broker", <Briefcase className="h-3.5 w-3.5" />, "Broker")}
    </div>
  );
}
