import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogIn, Sparkles } from "lucide-react";
import { createContext, useContext } from "react";

/** Whether the current viewer is browsing without auth */
const BrowseContext = createContext(false);
export const useIsBrowsing = () => useContext(BrowseContext);

/**
 * Allows unauthenticated users to VIEW a page but shows a
 * persistent sign-up banner. Components can check `useIsBrowsing()`
 * to disable interactive features (e.g. "Run Task" buttons).
 */
export default function BrowsableRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // Authenticated — render normally
  if (user) return <BrowseContext.Provider value={false}>{children}</BrowseContext.Provider>;

  // Unauthenticated — render with browse banner
  return (
    <BrowseContext.Provider value={true}>
      <div className="relative min-h-screen">
        {/* Sticky sign-up banner */}
        <div className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-primary/20 bg-primary/5 backdrop-blur-md px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-foreground/80">
              You're previewing Glass AI — <span className="font-semibold text-foreground">sign up free</span> to run tasks and save your work.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => navigate("/auth")}>
              <LogIn className="mr-1.5 h-3.5 w-3.5" />
              Log in
            </Button>
            <Button size="sm" onClick={() => navigate("/auth")}>
              Get Started Free
            </Button>
          </div>
        </div>
        {children}
      </div>
    </BrowseContext.Provider>
  );
}
