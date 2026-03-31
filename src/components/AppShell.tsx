import { useState, useEffect, useMemo, createContext, useContext, lazy, Suspense } from "react";
import { useTrackPageView } from "@/hooks/useTrackEvent";
import { useIsBrowsing } from "@/components/BrowsableRoute";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Sparkles, Users, CalendarDays, Settings, LogOut, LogIn, Menu,
  ChevronDown, ChevronRight, Megaphone, Kanban, FolderOpen, FolderKanban,
  LayoutTemplate, Package, Activity, FileText, Trophy, Share2,
  Brain, BarChart3, Building2, Puzzle, Download, Map, CreditCard,
  MessageCircle, Compass, Play, ToggleLeft, ToggleRight, ListChecks,
  Lock, User, Briefcase, Terminal, MessageSquareShare, ClipboardCheck
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { usePersona, type Persona } from "@/hooks/usePersona";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import GlassActiveIndicator from "@/components/GlassActiveIndicator";
import ThemeToggle from "@/components/ThemeToggle";
import KeyboardShortcuts from "@/components/KeyboardShortcuts";
import NotificationCenter from "@/components/NotificationCenter";
import NotificationToast from "@/components/NotificationToast";
import { useAchievementCelebration } from "@/hooks/useAchievementCelebration";
import { useToolResultListener } from "@/hooks/useToolResultListener";
import { cn } from "@/lib/utils";
import glassIcon from "@/assets/glass-ai-icon-purple.png";
import CapabilityCascade, { useCapabilityCascade } from "@/components/onboarding/CapabilityCascade";
import ActivationPrompt from "@/components/ActivationPrompt";
import GlassGuide from "@/components/GlassGuide";
import { GlobalChatProvider, useGlobalChat } from "@/contexts/GlobalChatContext";

const InlineChatSheet = lazy(() => import("@/components/InlineChatSheet"));
// Export cascade context so child pages can trigger reveals
const CascadeContext = createContext<{ triggerCascade: (trigger: string) => void }>({ triggerCascade: () => {} });
export const useCascade = () => useContext(CascadeContext);

interface NavItemData {
  to: string;
  icon: React.ElementType;
  label: string;
}

// Pro tools
const proNav: NavItemData[] = [
  { to: "/plans", icon: ListChecks, label: "Plans" },
  { to: "/products", icon: Package, label: "Product Studio" },
  { to: "/campaigns", icon: Megaphone, label: "Outreach" },
  { to: "/social-copilot", icon: MessageSquareShare, label: "Social Copilot" },
  { to: "/deals", icon: Kanban, label: "Pipeline" },
  { to: "/documents", icon: FolderOpen, label: "Files" },
  { to: "/templates", icon: LayoutTemplate, label: "Templates" },
  { to: "/marketplace", icon: Package, label: "Marketplace" },
  { to: "/followups", icon: Brain, label: "Follow-ups" },
  { to: "/chat", icon: MessageCircle, label: "Chat" },
  { to: "/coach", icon: Compass, label: "Companion" },
];

const insightsNav: NavItemData[] = [
  { to: "/sessions", icon: Activity, label: "History" },
  { to: "/reviews", icon: ClipboardCheck, label: "Feedback" },
  { to: "/agent/ops", icon: BarChart3, label: "Agent Ops" },
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
  { to: "/metrics", icon: Activity, label: "Metrics" },
  { to: "/achievements", icon: Trophy, label: "Milestones" },
];

const settingsNav: NavItemData[] = [
  { to: "/settings", icon: Settings, label: "Settings" },
  { to: "/billing", icon: CreditCard, label: "Billing" },
  { to: "/org", icon: Building2, label: "Team" },
  { to: "/launch-command", icon: Play, label: "Launch HQ" },
  { to: "/download", icon: Download, label: "Get the App" },
  { to: "/sharing", icon: Share2, label: "Sharing" },
  { to: "/extension", icon: Puzzle, label: "Extension" },
  { to: "/roadmap", icon: Map, label: "Roadmap" },
];

// Persona-specific accent styles
function getAccentClasses(persona: Persona) {
  switch (persona) {
    case "personal":
      return {
        activeBg: "bg-primary/10",
        activeText: "text-primary",
        iconBg: "bg-primary/10",
        tagline: "text-primary/70",
        ring: "focus-visible:ring-primary",
      };
    case "professional":
      return {
        activeBg: "bg-accent/10",
        activeText: "text-accent",
        iconBg: "bg-accent/10",
        tagline: "text-accent/70",
        ring: "focus-visible:ring-accent",
      };
    case "openclaw":
      return {
        activeBg: "bg-destructive/10",
        activeText: "text-destructive",
        iconBg: "bg-destructive/10",
        tagline: "text-destructive/70",
        ring: "focus-visible:ring-destructive",
      };
  }
}

// Routes that guests can browse freely (no lock icon)
const BROWSABLE_ROUTES = new Set([
  "/dashboard", "/chat", "/templates", "/marketplace", "/roadmap", "/download", "/support", "/projects"
]);

function NavItem({ to, icon: Icon, label, active, accent, isBrowsing, onGatedClick }: {
  to: string; icon: any; label: string; active: boolean;
  accent: ReturnType<typeof getAccentClasses>;
  isBrowsing?: boolean;
  onGatedClick?: (label: string) => void;
}) {
  const isGated = isBrowsing && !BROWSABLE_ROUTES.has(to);

  if (isGated) {
    return (
      <button
        onClick={() => onGatedClick?.(label)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
          "text-muted-foreground/50 hover:bg-secondary/40 hover:text-muted-foreground cursor-pointer"
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{label}</span>
        <Lock className="h-3 w-3 ml-auto text-muted-foreground/40" />
      </button>
    );
  }

  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
        active
          ? `${accent.activeBg} ${accent.activeText}`
          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </Link>
  );
}

function NavGroup({ title, items, pathname, defaultOpen = false, accent, isBrowsing, onGatedClick }: {
  title: string; items: NavItemData[]; pathname: string; defaultOpen?: boolean;
  accent: ReturnType<typeof getAccentClasses>;
  isBrowsing?: boolean;
  onGatedClick?: (label: string) => void;
}) {
  const hasActive = items.some(i => pathname === i.to);
  const [open, setOpen] = useState(defaultOpen || hasActive);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60 hover:text-muted-foreground transition-colors"
      >
        {title}
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
      </button>
      {open && (
        <div className="space-y-0.5 mt-1">
          {items.map(item => (
            <NavItem key={item.to} {...item} active={pathname === item.to} accent={accent} isBrowsing={isBrowsing} onGatedClick={onGatedClick} />
          ))}
        </div>
      )}
    </div>
  );
}

function AppShellInner({ children }: { children: React.ReactNode }) {
  const { chatState, closeChat } = useGlobalChat();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { needsOnboarding, isLoading: prefsLoading, savePreferences, isSaving } = useUserPreferences();
  const { persona, setPersona, config } = usePersona();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [proMode, setProMode] = useState(() => {
    const stored = localStorage.getItem("glass-advanced-mode");
    if (stored === null) return persona !== "personal";
    return stored === "true";
  });
  useAchievementCelebration();
  useToolResultListener();
  useTrackPageView();
  const isBrowsing = useIsBrowsing();
  const { activeReveal, triggerCascade, dismiss: dismissCascade } = useCapabilityCascade();
  const [gatedFeature, setGatedFeature] = useState<string | null>(null);
  const [guidanceOpen, setGuidanceOpen] = useState(false);

  const handleGatedClick = (label: string) => setGatedFeature(label);

  // ? key opens Visual Guidance
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault();
        setGuidanceOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const accent = getAccentClasses(persona);

  // Build core nav from persona config labels + routes
  const taskIcon = persona === "personal" ? FolderOpen : Sparkles;
  const coreNav: NavItemData[] = useMemo(() => [
    { to: config.navRoutes.home, icon: Home, label: config.navLabels.home },
    { to: config.navRoutes.tasks, icon: taskIcon, label: config.navLabels.tasks },
    { to: config.navRoutes.projects, icon: FolderKanban, label: config.navLabels.projects },
    { to: config.navRoutes.contacts, icon: Users, label: config.navLabels.contacts },
    { to: config.navRoutes.schedule, icon: CalendarDays, label: config.navLabels.schedule },
  ], [config.navLabels, config.navRoutes, taskIcon]);

  // Chat label from persona
  const personaProNav = useMemo(() =>
    proNav.map(item =>
      item.to === "/chat" ? { ...item, label: config.navLabels.chat } : item
    ),
    [config.navLabels.chat]
  );

  useEffect(() => { setMobileOpen(false); window.scrollTo(0, 0); }, [location.pathname]);

  // Wrap persona switch: navigate home + reset to simple mode (except OpenClaw)
  const handlePersonaSwitch = (newPersona: Persona) => {
    setPersona(newPersona);
    if (newPersona !== "openclaw") {
      setProMode(false);
    }
    navigate("/dashboard");
  };

  // Sync proMode when persona changes — openclaw should always show full nav
  useEffect(() => {
    if (persona === "openclaw" && !proMode) {
      setProMode(true);
    }
  }, [persona]);

  useEffect(() => {
    localStorage.setItem("glass-advanced-mode", String(proMode));
  }, [proMode]);

  // OpenClaw uses monospace font for sidebar
  const isOpenClaw = persona === "openclaw";

  const sidebarContent = (
    <div className={cn("flex flex-col h-full", isOpenClaw && "font-mono")}>
      {/* Logo */}
      <div className="p-4 pb-2">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className={cn(
            "flex h-9 w-9 items-center justify-center rounded-xl overflow-hidden",
            accent.iconBg
          )}>
            <img src={glassIcon} alt="Glass AI" className="h-7 w-7 object-contain" />
          </div>
          <div>
            <h1 className={cn(
              "text-base font-bold tracking-tight text-foreground",
              isOpenClaw && "text-sm tracking-wider uppercase"
            )}>
              {isOpenClaw ? "GLASS // OC" : <>Glass AI<sup className="text-[7px] align-super font-normal">™</sup></>}
            </h1>
            <p className={cn("text-[10px]", accent.tagline)}>
              {config.tagline}
            </p>
          </div>
        </Link>
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        {/* Core — always visible */}
        <div className="space-y-0.5">
          {coreNav.map(item => (
            <NavItem key={item.to} {...item} active={location.pathname === item.to} accent={accent} isBrowsing={isBrowsing} onGatedClick={handleGatedClick} />
          ))}
        </div>

        {/* Pro tools — toggled */}
        {proMode && (
          <>
            <NavGroup title={isOpenClaw ? "Modules" : "Tools"} items={personaProNav} pathname={location.pathname} defaultOpen accent={accent} isBrowsing={isBrowsing} onGatedClick={handleGatedClick} />
            <NavGroup title={isOpenClaw ? "Telemetry" : "Insights"} items={insightsNav} pathname={location.pathname} accent={accent} isBrowsing={isBrowsing} onGatedClick={handleGatedClick} />
            <NavGroup title={isOpenClaw ? "System" : "Account"} items={settingsNav} pathname={location.pathname} accent={accent} isBrowsing={isBrowsing} onGatedClick={handleGatedClick} />
          </>
        )}

        {/* Minimal settings when not pro */}
        {!proMode && (
          <div className="space-y-0.5">
            <NavItem to="/settings" icon={Settings} label={isOpenClaw ? "Config" : "Settings"} active={location.pathname === "/settings"} accent={accent} isBrowsing={isBrowsing} onGatedClick={handleGatedClick} />
          </div>
        )}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-border/50 p-3 space-y-2">
        {/* Persona switcher */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-all"
            >
              {persona === "personal" && <User className={cn("h-4 w-4", accent.activeText)} />}
              {persona === "professional" && <Briefcase className={cn("h-4 w-4", accent.activeText)} />}
              {persona === "openclaw" && <Terminal className={cn("h-4 w-4", accent.activeText)} />}
              <span className={cn("font-semibold", accent.activeText)}>
                {persona === "personal" ? "Personal" : persona === "professional" ? "Professional" : "OpenClaw"}
              </span>
              <ChevronDown className="h-3 w-3 ml-auto" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuItem onClick={() => handlePersonaSwitch("personal")} className="gap-3">
              <User className="h-4 w-4 text-primary" />
              <div>
                <div className="font-medium text-sm">Personal</div>
                <div className="text-[10px] text-muted-foreground">Life, wellness, creations</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePersonaSwitch("professional")} className="gap-3">
              <Briefcase className="h-4 w-4 text-accent-foreground" />
              <div>
                <div className="font-medium text-sm">Professional</div>
                <div className="text-[10px] text-muted-foreground">CRM, outreach, pipeline</div>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handlePersonaSwitch("openclaw")} className="gap-3">
              <Terminal className="h-4 w-4 text-destructive" />
              <div>
                <div className="font-medium text-sm">OpenClaw</div>
                <div className="text-[10px] text-muted-foreground">Full access, all modules</div>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Advanced mode toggle — pulses in simple mode to draw attention */}
        {!isOpenClaw && (
          <button
            onClick={() => setProMode(!proMode)}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all",
              proMode
                ? "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                : "text-foreground bg-secondary/40 hover:bg-secondary/60 ring-1 ring-primary/30 animate-[pulse_3s_ease-in-out_infinite]"
            )}
            title={proMode ? "Switch to simple mode with fewer menu items" : "Show all tools, insights, and settings"}
          >
            {proMode ? <ToggleRight className={cn("h-4 w-4", accent.activeText)} /> : <ToggleLeft className="h-4 w-4 text-primary" />}
            <span>{proMode ? "Advanced" : "Simple"}</span>
            <span className={cn("ml-auto text-[10px]", proMode ? "text-muted-foreground/50" : "text-primary/70 font-medium")}>
              {proMode ? "all tools" : "tap for more →"}
            </span>
          </button>
        )}
        {isOpenClaw && (
          <button
            onClick={() => setProMode(!proMode)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-all"
            title={proMode ? "Switch to simple mode with fewer menu items" : "Show all tools, insights, and settings"}
          >
            {proMode ? <ToggleRight className={cn("h-4 w-4", accent.activeText)} /> : <ToggleLeft className="h-4 w-4" />}
            <span>{proMode ? "Full Access" : "Simple"}</span>
            <span className="ml-auto text-[10px] text-muted-foreground/50">{proMode ? "all tools" : "core only"}</span>
          </button>
        )}

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <NotificationCenter />
          {/* Visual Guidance trigger */}
          <button
            onClick={() => setGuidanceOpen(true)}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
            title="Visual Guidance (?)"
          >
            <Compass className="h-4 w-4" />
          </button>
          {isBrowsing ? (
            <Link to="/auth">
              <Button
                variant="default"
                size="sm"
                className="gap-2 flex-1"
              >
                <LogIn className="h-4 w-4" />
                <span className="text-sm">Sign Up Free</span>
              </Button>
            </Link>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={signOut}
              className="gap-2 text-muted-foreground hover:text-destructive flex-1 justify-start"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-sm">Sign Out</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <CascadeContext.Provider value={{ triggerCascade }}>
    <ActivationPrompt open={!!gatedFeature} onClose={() => setGatedFeature(null)} feature={gatedFeature || "this feature"} />
    <div className="min-h-screen bg-background flex">
      {/* Desktop sidebar */}
      <aside className={cn(
        "hidden md:flex w-64 shrink-0 border-r border-border/50 bg-card/50 backdrop-blur-sm flex-col sticky top-0 h-screen",
        isOpenClaw && "bg-black/60 border-red-500/20"
      )}>
        {sidebarContent}
      </aside>

      {/* Mobile header + drawer */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto h-screen">
        <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/dashboard" className="flex items-center gap-2">
              <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg overflow-hidden", accent.iconBg)}>
                <img src={glassIcon} alt="Glass AI" className="h-6 w-6 object-contain" />
              </div>
              <span className={cn("text-base font-bold", isOpenClaw && "font-mono text-sm uppercase tracking-wider")}>
                {isOpenClaw ? "GLASS//OC" : <>Glass AI<sup className="text-[7px] align-super font-normal">™</sup></>}
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </header>

        {/* Mobile drawer overlay */}
        {mobileOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/40 z-40 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <aside className={cn(
              "fixed top-0 left-0 bottom-0 w-72 z-50 bg-card border-r border-border/50 md:hidden overflow-y-auto",
              isOpenClaw && "bg-black/90 border-red-500/20"
            )}>
              {sidebarContent}
            </aside>
          </>
        )}

        {/* Main content */}
        <main className="flex-1 container py-6 md:py-8">{children}</main>
      </div>

      {/* Onboarding wizard */}
      {!prefsLoading && needsOnboarding && (
        <OnboardingWizard
          onComplete={savePreferences}
          onSkip={() => savePreferences({ onboarding_completed: true })}
          isSaving={isSaving}
        />
      )}

      <GlassActiveIndicator />
      <KeyboardShortcuts />
      <NotificationToast />
      <CapabilityCascade reveal={activeReveal} onDismiss={dismissCascade} />
      <GlassGuide isOpen={guidanceOpen} onToggle={() => setGuidanceOpen(!guidanceOpen)} />

      {/* Global chat panel — persists across all navigation */}
      <Suspense fallback={null}>
        <InlineChatSheet
          isOpen={chatState.isOpen}
          onClose={closeChat}
          initialQuery={chatState.initialQuery}
          taskMode={chatState.taskMode}
        />
      </Suspense>
    </div>
    </CascadeContext.Provider>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <GlobalChatProvider>
      <AppShellInner>{children}</AppShellInner>
    </GlobalChatProvider>
  );
}
