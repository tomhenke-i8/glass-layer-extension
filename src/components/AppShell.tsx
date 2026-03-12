import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, Puzzle, Activity, Compass, Settings, Trophy, Share2, Download, LogOut, MessageCircle, Brain, Menu, X, CreditCard, BarChart3, Building2, Bot, LayoutTemplate, Package, Map, Megaphone, CalendarDays, Users, Kanban, FolderOpen } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useUserTier, tierNavFilter } from "@/hooks/useUserTier";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import GlassActiveIndicator from "@/components/GlassActiveIndicator";
import ThemeToggle from "@/components/ThemeToggle";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";
import NotificationCenter from "@/components/NotificationCenter";
import NotificationToast from "@/components/NotificationToast";
import { useAchievementCelebration } from "@/hooks/useAchievementCelebration";

const EXTENSION_CURRENT_VERSION = "0.6.1";

const navItems = [
  { to: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/agent", icon: Bot, label: "Agent" },
  { to: "/contacts", icon: Users, label: "Contacts" },
  { to: "/deals", icon: Kanban, label: "Deals" },
  { to: "/campaigns", icon: Megaphone, label: "Campaigns" },
  { to: "/scheduling", icon: CalendarDays, label: "Scheduling" },
  { to: "/documents", icon: FolderOpen, label: "Documents" },
  { to: "/templates", icon: LayoutTemplate, label: "Templates" },
  { to: "/marketplace", icon: Package, label: "Marketplace" },
  { to: "/coach", icon: Compass, label: "Companion" },
  { to: "/chat", icon: MessageCircle, label: "Chat" },
  { to: "/sessions", icon: Activity, label: "Sessions" },
  { to: "/reports", icon: FileText, label: "Reports" },
  { to: "/achievements", icon: Trophy, label: "Achievements" },
  { to: "/sharing", icon: Share2, label: "Sharing" },
  { to: "/followups", icon: Brain, label: "Follow-ups" },
  { to: "/settings", icon: Settings, label: "Settings" },
  { to: "/billing", icon: CreditCard, label: "Billing" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/org", icon: Building2, label: "Organization" },
  { to: "/extension", icon: Puzzle, label: "Extension" },
  { to: "/download", icon: Download, label: "Download" },
  { to: "/roadmap", icon: Map, label: "Roadmap" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { tier } = useUserTier();
  const { needsOnboarding, isLoading: prefsLoading, savePreferences, isSaving } = useUserPreferences();
  const [mobileOpen, setMobileOpen] = useState(false);
  useAchievementCelebration();

  // Auto-close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const allowedPaths = tierNavFilter[tier];
  const visibleNav = navItems.filter((item) => allowedPaths.includes(item.to) || item.to === "/settings");

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <span className="text-lg font-bold text-primary">G</span>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Glass AI</h1>
              <p className="text-xs text-muted-foreground">Your Window into OpenClaw Power</p>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1 overflow-x-auto" aria-label="Main navigation">
            {visibleNav.map(({ to, icon: Icon, label }) => {
              const active = location.pathname === to;
              const lastDownloaded = typeof window !== "undefined" ? localStorage.getItem("glassai_ext_version") : null;
              const showUpdateDot = to === "/download" && (!lastDownloaded || lastDownloaded !== EXTENSION_CURRENT_VERSION);
              return (
                <Tooltip key={to}>
                  <TooltipTrigger asChild>
                    <Link
                      to={to}
                      aria-current={active ? "page" : undefined}
                      className={`relative flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all whitespace-nowrap ${
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden lg:inline">{label}</span>
                      {showUpdateDot && (
                        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" aria-label="Update available" />
                      )}
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="lg:hidden">
                    {label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
            <NotificationCenter />
            <ThemeToggle />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={signOut}
                  className="gap-2 text-muted-foreground hover:text-destructive"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden lg:inline">Sign Out</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="lg:hidden">
                Sign Out
              </TooltipContent>
            </Tooltip>
          </nav>

          {/* Mobile hamburger */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileOpen && (
          <nav className="md:hidden border-t border-border/50 bg-background/95 backdrop-blur-xl" aria-label="Mobile navigation">
            <div className="container py-3 space-y-1">
              {visibleNav.map(({ to, icon: Icon, label }) => {
                const active = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                );
              })}
              <Button
                variant="ghost"
                size="sm"
                onClick={signOut}
                className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive px-3 py-2.5"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </nav>
        )}
      </header>

      {/* Main content */}
      <main className="container py-8">{children}</main>

      {/* Onboarding wizard */}
      {!prefsLoading && needsOnboarding && (
        <OnboardingWizard
          onComplete={savePreferences}
          onSkip={() => savePreferences({ onboarding_completed: true })}
          isSaving={isSaving}
        />
      )}

      {/* Glass active indicator */}
      <GlassActiveIndicator />
      <KeyboardShortcuts />
      <NotificationToast />
    </div>
  );
}
