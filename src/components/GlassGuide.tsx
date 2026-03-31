import { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import {
  Search, X, Compass, ChevronRight, ChevronLeft,
  CheckCircle2, ArrowRight, Sparkles, Eye,
  Download, Megaphone, Settings, Users, BarChart3,
  MessageCircle, Briefcase, Terminal, Package,
  Kanban, FileText, LayoutTemplate, CreditCard,
  Brain, Trophy, Monitor, Chrome, Layout, CalendarDays,
  Share2, Play, Map, Puzzle, FolderOpen, GripHorizontal,
  Minimize2, Maximize2, HelpCircle, Lightbulb, Send,
} from "lucide-react";
import { findPageElements, type HighlightTarget } from "./PageHighlights";
import InlineChatSheet from "@/components/InlineChatSheet";
import { cn } from "@/lib/utils";

// ─── Walkthrough definitions ─────────────────────────────────────────────

export interface WalkthroughStep {
  instruction: string;
  route?: string;
  selector?: string;
  sidebarText?: string;
  text?: string;
  description?: string;
  action?: "click" | "toggle" | "observe";
}

export interface Walkthrough {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  category: "navigation" | "setup" | "features" | "advanced";
  keywords: string[];
  /** Routes where this walkthrough is contextually relevant */
  relevantRoutes?: string[];
  steps: WalkthroughStep[];
}

const WALKTHROUGHS: Walkthrough[] = [
  // ─ Navigation
  {
    id: "switch-openclaw",
    title: "Switch to OpenClaw mode",
    description: "See the full technical view with all modules exposed",
    icon: Terminal,
    category: "navigation",
    keywords: ["openclaw", "power", "advanced", "technical", "mode", "switch", "version"],
    relevantRoutes: ["/dashboard", "/settings"],
    steps: [
      { instruction: "Open the persona switcher at the bottom of the sidebar", sidebarText: "Professional", description: "This dropdown lets you switch between Personal, Professional, and OpenClaw views." },
      { instruction: "Select 'OpenClaw' from the dropdown", text: "OpenClaw", description: "OpenClaw mode exposes every module, uses technical labels, and defaults to Advanced view." },
    ],
  },
  {
    id: "toggle-advanced",
    title: "Show all tools (Advanced mode)",
    description: "Expand the sidebar to reveal all tools, insights, and settings",
    icon: Eye,
    category: "navigation",
    keywords: ["advanced", "simple", "toggle", "more", "tools", "hidden", "show", "all", "expand", "where"],
    relevantRoutes: ["/dashboard"],
    steps: [
      { instruction: "Find the Simple/Advanced toggle at the bottom of the sidebar", sidebarText: "Simple", description: "When in 'Simple' mode, most tools are hidden to reduce clutter." },
      { instruction: "Click it to switch to 'Advanced' — the full sidebar will appear", description: "You'll now see Tools, Insights, and Account sections." },
    ],
  },
  {
    id: "find-download",
    title: "Download the app or extension",
    description: "Find where to install the browser extension or desktop app",
    icon: Download,
    category: "navigation",
    keywords: ["download", "extension", "desktop", "install", "app", "chrome", "browser", "get"],
    relevantRoutes: ["/download", "/extension"],
    steps: [
      { instruction: "Make sure Advanced mode is enabled (bottom of sidebar)", sidebarText: "Simple" },
      { instruction: "Scroll down to the 'Account' section in the sidebar" },
      { instruction: "Click 'Get the App'", sidebarText: "Get the App", route: "/download", description: "Download the Chrome extension and desktop apps." },
    ],
  },
  {
    id: "install-extension",
    title: "Install the Chrome extension (step by step)",
    description: "Visual walkthrough of sideloading the Glass AI extension",
    icon: Chrome,
    category: "setup",
    keywords: ["install", "extension", "chrome", "sideload", "load unpacked", "developer mode", "how", "help"],
    relevantRoutes: ["/extension", "/download"],
    steps: [
      { instruction: "Click 'Download Extension' on this page", route: "/extension", text: "Download Extension", description: "Downloads a .zip file with the extension pre-configured for your account." },
      { instruction: "Unzip the downloaded file", description: "Windows: right-click → 'Extract All'. Mac: double-click the .zip." },
      { instruction: "Open chrome://extensions in your browser", description: "Type chrome://extensions in the address bar and press Enter." },
      { instruction: "Enable 'Developer mode'", description: "Toggle in top-right corner of the extensions page." },
      { instruction: "Click 'Load unpacked'", description: "Navigate to the unzipped folder and select it." },
      { instruction: "Pin the extension to your toolbar", description: "Click 🧩 → pin Glass AI. You're all set! 🎉" },
    ],
  },
  {
    id: "run-campaign",
    title: "Create an outreach campaign",
    description: "Generate reports and launch influencer or business campaigns",
    icon: Megaphone,
    category: "features",
    keywords: ["campaign", "outreach", "influencer", "email", "batch", "report", "launch"],
    relevantRoutes: ["/campaigns"],
    steps: [
      { instruction: "Navigate to Outreach in the sidebar", sidebarText: "Outreach", route: "/campaigns" },
      { instruction: "Use the Batch Report Generator — pick a preset or upload CSV", text: "Influencer Audit Reports" },
      { instruction: "Hit 'Generate Reports' and wait for processing", text: "Generate Reports" },
      { instruction: "Scroll down to deploy a campaign template", text: "New Campaign" },
    ],
  },
  {
    id: "manage-pipeline",
    title: "View and manage your sales pipeline",
    description: "See deals, stages, and contact activity",
    icon: Kanban,
    category: "features",
    keywords: ["pipeline", "deals", "sales", "crm", "contacts", "kanban", "stages"],
    relevantRoutes: ["/deals", "/contacts"],
    steps: [
      { instruction: "Enable Advanced mode if not already visible", sidebarText: "Simple" },
      { instruction: "Click 'Pipeline' in the Tools section", sidebarText: "Pipeline", route: "/deals" },
      { instruction: "Click any deal to see details, or '+ New Deal' to create one" },
    ],
  },
  {
    id: "product-studio",
    title: "Sell reports with Product Studio",
    description: "Create sellable intelligence products via Stripe",
    icon: Package,
    category: "features",
    keywords: ["product", "studio", "sell", "report", "stripe", "monetize", "revenue"],
    relevantRoutes: ["/products"],
    steps: [
      { instruction: "Click 'Product Studio' in the sidebar", sidebarText: "Product Studio", route: "/products" },
      { instruction: "Create a new product or select an existing report to sell" },
    ],
  },
  {
    id: "setup-email",
    title: "Set up email infrastructure",
    description: "Configure domains, identities, and warming for outreach",
    icon: FileText,
    category: "setup",
    keywords: ["email", "domain", "smtp", "warming", "setup", "configure", "identity"],
    relevantRoutes: ["/settings"],
    steps: [
      { instruction: "Go to Settings", sidebarText: "Settings", route: "/settings" },
      { instruction: "Scroll to the Email section to see domains and warming status", text: "Email" },
    ],
  },
  {
    id: "change-persona",
    title: "Switch between Personal and Professional",
    description: "Change your persona to see different tools and layouts",
    icon: Briefcase,
    category: "setup",
    keywords: ["persona", "personal", "professional", "switch", "mode", "view"],
    relevantRoutes: ["/dashboard", "/settings"],
    steps: [
      { instruction: "Find the persona switcher at the bottom of the sidebar", sidebarText: "Professional" },
      { instruction: "Click it and choose your desired persona" },
    ],
  },
  {
    id: "view-agent-ops",
    title: "Monitor agent runs and history",
    description: "See what your agent has done and review past runs",
    icon: BarChart3,
    category: "advanced",
    keywords: ["agent", "runs", "history", "monitor", "ops", "activity"],
    relevantRoutes: ["/agent/ops", "/agent"],
    steps: [
      { instruction: "Enable Advanced mode in the sidebar", sidebarText: "Simple" },
      { instruction: "Open 'Agent Ops' under Insights", sidebarText: "Agent Ops", route: "/agent/ops" },
    ],
  },
  {
    id: "booking-calendar",
    title: "Set up booking pages",
    description: "Create a public booking page for scheduling calls",
    icon: CalendarDays,
    category: "setup",
    keywords: ["booking", "calendar", "schedule", "meeting", "call"],
    relevantRoutes: ["/scheduling"],
    steps: [
      { instruction: "Click 'Calendar' in the sidebar", sidebarText: "Calendar", route: "/scheduling" },
      { instruction: "Create a booking page with availability and duration" },
    ],
  },
  {
    id: "marketplace-agents",
    title: "Browse and install community agents",
    description: "Find pre-built agent workflows in the Marketplace",
    icon: Package,
    category: "features",
    keywords: ["marketplace", "community", "agents", "install", "browse"],
    relevantRoutes: ["/marketplace"],
    steps: [
      { instruction: "Click 'Marketplace' in the sidebar", sidebarText: "Marketplace", route: "/marketplace" },
      { instruction: "Browse by category or search for specific capabilities" },
    ],
  },
  {
    id: "qa-review",
    title: "Capture QA feedback with screenshots",
    description: "Use the QA Review tool to document issues with inline screenshots",
    icon: Eye,
    category: "features",
    keywords: ["qa", "review", "feedback", "screenshot", "capture", "bug", "note"],
    relevantRoutes: ["/reviews"],
    steps: [
      { instruction: "Click the 'QA Review' button at the bottom-right of any page", description: "A floating capture panel will open where you can type notes and take screenshots." },
      { instruction: "Type your observation and toggle the screenshot option", description: "Press ⌘+Enter or click 'Capture' to save each note with an inline screenshot." },
      { instruction: "When done, click 'Save Review' to persist your session", description: "Find saved reviews under Insights → QA Reviews in the sidebar." },
    ],
  },
  {
    id: "social-augmentation",
    title: "Activate Social Media Augmentation",
    description: "Load context and get AI reply suggestions on social platforms",
    icon: MessageCircle,
    category: "features",
    keywords: ["social", "augmentation", "copilot", "reply", "post", "x", "linkedin", "twitter"],
    relevantRoutes: ["/social-copilot", "/templates"],
    steps: [
      { instruction: "Navigate to the Social Copilot", sidebarText: "Social Copilot", route: "/social-copilot" },
      { instruction: "Load your context — describe topics, tone, and goals for responses" },
      { instruction: "Navigate to your social platform (X, LinkedIn, etc.)" },
      { instruction: "Right-click any post to get AI-powered response suggestions" },
    ],
  },
];

// ─── Page help text ──────────────────────────────────────────────────────
const PAGE_HELP: Record<string, string> = {
  "/dashboard": "Your home base — see activity, quick actions, and get started.",
  "/chat": "Chat with Glass AI — type your goal and let the agent handle it.",
  "/agent": "Start, monitor, and control your agent runs.",
  "/templates": "Browse and launch one-click task templates.",
  "/marketplace": "Discover community-built agents.",
  "/sessions": "Review your past sessions and results.",
  "/reports": "View automated reports and summaries.",
  "/settings": "Configure preferences, privacy, and account.",
  "/billing": "Manage your subscription and payments.",
  "/achievements": "Track milestones and achievements.",
  "/coach": "AI-powered coaching and guidance.",
  "/followups": "Review follow-up items from past sessions.",
  "/campaigns": "Create and manage outreach campaigns.",
  "/deals": "Your sales pipeline — leads to won deals.",
  "/contacts": "Manage your contacts and companies.",
  "/products": "Create and sell intelligence products.",
  "/social-copilot": "Draft and enhance social media posts.",
  "/reviews": "Browse your QA review sessions.",
  "/extension": "Install and configure the browser extension.",
  "/download": "Download the app and extension.",
};

// ─── Category labels ─────────────────────────────────────────────────────
const CATEGORY_META: Record<string, { label: string; color: string }> = {
  navigation: { label: "Finding Things", color: "text-primary" },
  setup: { label: "Setup & Config", color: "text-[hsl(152,60%,48%)]" },
  features: { label: "Features & Tools", color: "text-[hsl(210,80%,60%)]" },
  advanced: { label: "Power User", color: "text-[hsl(38,92%,55%)]" },
};

// ─── Main Component ──────────────────────────────────────────────────────

interface GlassGuideProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function GlassGuide({ isOpen, onToggle }: GlassGuideProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const dragControls = useDragControls();

  const [query, setQuery] = useState("");
  const [activeWalkthrough, setActiveWalkthrough] = useState<Walkthrough | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [highlightTargets, setHighlightTargets] = useState<HighlightTarget[]>([]);
  const [minimized, setMinimized] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  // ─── Page-aware suggestions ──────────────────────────────────────────
  const pageSuggestions = useMemo(() => {
    return WALKTHROUGHS.filter(
      (w) => w.relevantRoutes?.some((r) => location.pathname.startsWith(r))
    ).slice(0, 3);
  }, [location.pathname]);

  const helpText = PAGE_HELP[location.pathname] || "Need help? Search below or ask Glass AI.";

  // ─── Search filter ───────────────────────────────────────────────────
  const filtered = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return WALKTHROUGHS.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.keywords.some((k) => k.includes(q))
    );
  }, [query]);

  const grouped = useMemo(() => {
    const items = query.trim() ? filtered : pageSuggestions;
    const groups: Record<string, Walkthrough[]> = {};
    for (const w of items) {
      if (!groups[w.category]) groups[w.category] = [];
      groups[w.category].push(w);
    }
    return groups;
  }, [query, filtered, pageSuggestions]);

  // ─── External trigger events ─────────────────────────────────────────
  useEffect(() => {
    const handler = (e: CustomEvent<{ walkthroughId: string }>) => {
      const w = WALKTHROUGHS.find((wt) => wt.id === e.detail.walkthroughId);
      if (w) {
        startWalkthrough(w);
      }
    };
    window.addEventListener("start-walkthrough", handler as EventListener);
    return () => window.removeEventListener("start-walkthrough", handler as EventListener);
  }, []);

  // ─── Start walkthrough ───────────────────────────────────────────────
  const startWalkthrough = useCallback((w: Walkthrough) => {
    setActiveWalkthrough(w);
    setCurrentStep(0);
    setCompletedSteps(new Set());
    setMinimized(false);
    const firstStep = w.steps[0];
    if (firstStep.route && location.pathname !== firstStep.route) {
      navigate(firstStep.route);
    }
  }, [navigate, location.pathname]);

  // ─── Auto-advance: detect route changes that match next step ─────────
  useEffect(() => {
    if (!activeWalkthrough) return;
    const step = activeWalkthrough.steps[currentStep];
    if (step?.route && location.pathname === step.route) {
      // Mark as visited — step is contextually complete
      setCompletedSteps((prev) => new Set([...prev, currentStep]));
    }
  }, [location.pathname, activeWalkthrough, currentStep]);

  // ─── Highlight current step target ───────────────────────────────────
  useEffect(() => {
    if (!activeWalkthrough) {
      setHighlightTargets([]);
      return;
    }
    const step = activeWalkthrough.steps[currentStep];
    if (!step) return;

    const timer = setTimeout(() => {
      const queries: Array<{ text?: string; selector?: string; label: string; description?: string }> = [];
      if (step.selector) {
        queries.push({ selector: step.selector, label: step.instruction, description: step.description });
      } else if (step.sidebarText) {
        queries.push({ text: step.sidebarText, label: step.instruction, description: step.description });
      } else if (step.text) {
        queries.push({ text: step.text, label: step.instruction, description: step.description });
      }
      setHighlightTargets(queries.length > 0 ? findPageElements(queries) : []);
    }, 400);

    return () => clearTimeout(timer);
  }, [activeWalkthrough, currentStep, location.pathname]);

  // ─── Navigation ──────────────────────────────────────────────────────
  const nextStep = () => {
    if (!activeWalkthrough) return;
    setCompletedSteps((prev) => new Set([...prev, currentStep]));
    const nextIdx = currentStep + 1;
    if (nextIdx >= activeWalkthrough.steps.length) {
      setActiveWalkthrough(null);
      setCurrentStep(0);
      setCompletedSteps(new Set());
      setHighlightTargets([]);
      return;
    }
    const step = activeWalkthrough.steps[nextIdx];
    if (step.route && location.pathname !== step.route) navigate(step.route);
    setCurrentStep(nextIdx);
  };

  const prevStep = () => {
    if (currentStep <= 0) return;
    const step = activeWalkthrough?.steps[currentStep - 1];
    if (step?.route && location.pathname !== step.route) navigate(step.route);
    setCurrentStep(currentStep - 1);
  };

  const exitWalkthrough = () => {
    setActiveWalkthrough(null);
    setCurrentStep(0);
    setCompletedSteps(new Set());
    setHighlightTargets([]);
  };

  // ─── Keyboard shortcuts ──────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeWalkthrough) exitWalkthrough();
        else if (isOpen) onToggle();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, activeWalkthrough, onToggle]);

  // ─── Active walkthrough overlay (spotlight + step card) ──────────────
  const walkthroughOverlay = activeWalkthrough ? createPortal(
    <>
      {highlightTargets.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-[9998]"
          style={{ pointerEvents: "none" }}
        >
          <svg className="fixed inset-0 w-full h-full" style={{ pointerEvents: "auto" }} onClick={nextStep}>
            <path d={buildSpotlightMask(highlightTargets)} fill="rgba(0,0,0,0.5)" fillRule="evenodd" />
          </svg>
          {highlightTargets.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="fixed rounded-lg"
              style={{
                top: t.rect.top - 6, left: t.rect.left - 6,
                width: t.rect.width + 12, height: t.rect.height + 12,
                border: "3px solid hsl(var(--primary))",
                boxShadow: "0 0 0 4px hsl(var(--primary) / 0.15), 0 0 30px hsl(var(--primary) / 0.3)",
                pointerEvents: "none",
                animation: "glass-highlight-pulse 2s ease-in-out infinite",
              }}
            />
          ))}
        </motion.div>
      )}
    </>,
    document.body
  ) : null;

  // ─── Render ──────────────────────────────────────────────────────────

  return (
    <>
      {walkthroughOverlay}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            drag
            dragControls={dragControls}
            dragMomentum={false}
            dragElastic={0}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={cn(
              "fixed z-[9999] rounded-[28px] border border-border/40",
              "bg-card/60 backdrop-blur-xl shadow-2xl shadow-black/30",
              "flex flex-col overflow-hidden",
              minimized ? "w-[260px]" : "w-[360px]"
            )}
            style={{ right: 20, top: 72 }}
          >
            {/* Drag handle + header */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex items-center gap-2 px-4 py-3 cursor-grab active:cursor-grabbing border-b border-border/30 bg-gradient-to-r from-primary/5 to-transparent"
            >
              <GripHorizontal className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
              <Compass className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs font-semibold text-foreground flex-1">Glass Guide</span>

              <button
                onClick={() => setMinimized(!minimized)}
                className="h-6 w-6 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
              >
                {minimized ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
              </button>
              <button
                onClick={onToggle}
                className="h-6 w-6 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {!minimized && (
              <>
                {/* Active walkthrough step tracker */}
                {activeWalkthrough && (
                  <div className="border-b border-border/30">
                    <div className="px-4 pt-3 pb-1">
                      <p className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                        {activeWalkthrough.title}
                      </p>
                    </div>

                    {/* Step list with checkmarks */}
                    <div className="px-3 pb-2 space-y-1">
                      {activeWalkthrough.steps.map((step, i) => {
                        const isDone = completedSteps.has(i);
                        const isCurrent = i === currentStep;
                        return (
                          <button
                            key={i}
                            onClick={() => {
                              if (step.route && location.pathname !== step.route) navigate(step.route);
                              setCurrentStep(i);
                            }}
                            className={cn(
                              "w-full flex items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-all text-xs",
                              isCurrent
                                ? "bg-primary/10 text-primary"
                                : isDone
                                  ? "text-muted-foreground/60"
                                  : "text-muted-foreground hover:bg-secondary/40"
                            )}
                          >
                            <span className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold mt-0.5",
                              isDone
                                ? "bg-[hsl(152,60%,48%)]/15 text-[hsl(152,60%,48%)]"
                                : isCurrent
                                  ? "bg-primary/20 text-primary"
                                  : "bg-secondary/60 text-muted-foreground/50"
                            )}>
                              {isDone ? <CheckCircle2 className="h-3 w-3" /> : i + 1}
                            </span>
                            <span className={cn("leading-tight", isDone && "line-through opacity-60")}>
                              {step.instruction}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Step detail + nav */}
                    <div className="px-4 pb-3 pt-1 border-t border-border/20">
                      {activeWalkthrough.steps[currentStep]?.description && (
                        <p className="text-[11px] text-muted-foreground leading-relaxed mb-2">
                          {activeWalkthrough.steps[currentStep].description}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <button
                          onClick={prevStep}
                          disabled={currentStep === 0}
                          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                        >
                          <ChevronLeft className="w-3 h-3" /> Back
                        </button>
                        <button
                          onClick={exitWalkthrough}
                          className="text-[10px] text-muted-foreground/50 hover:text-destructive transition-colors"
                        >
                          Exit
                        </button>
                        <button
                          onClick={nextStep}
                          className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary/80 transition-colors"
                        >
                          {currentStep === activeWalkthrough.steps.length - 1 ? (
                            <><CheckCircle2 className="w-3 h-3" /> Done</>
                          ) : (
                            <>Next <ChevronRight className="w-3 h-3" /></>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Page context help */}
                {!activeWalkthrough && (
                  <div className="px-4 py-2.5 border-b border-border/20">
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{helpText}</p>
                  </div>
                )}

                {/* Search */}
                {!activeWalkthrough && (
                  <div className="flex items-center gap-2 px-3 border-b border-border/20">
                    <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="What do you want to do?"
                      className="flex-1 py-2.5 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                    />
                  </div>
                )}

                {/* Suggestions / search results */}
                {!activeWalkthrough && (
                  <div className="max-h-[320px] overflow-y-auto">
                    {Object.keys(grouped).length === 0 ? (
                      <div className="p-6 text-center">
                        {query.trim() ? (
                          <>
                            <Sparkles className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground">No guides match "{query}"</p>
                            <button
                              onClick={() => { setChatOpen(true); }}
                              className="mt-2 text-xs text-primary hover:underline"
                            >
                              Ask Glass AI instead →
                            </button>
                          </>
                        ) : (
                          <>
                            <HelpCircle className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground">Type what you want to do, or try:</p>
                            <p className="text-[10px] text-primary/60 mt-1">"install extension", "run campaign", "set up email"</p>
                          </>
                        )}
                      </div>
                    ) : (
                      Object.entries(grouped).map(([category, items]) => {
                        const meta = CATEGORY_META[category] || { label: category, color: "text-muted-foreground" };
                        return (
                          <div key={category}>
                            <div className="px-4 pt-2.5 pb-1">
                              <span className={cn("text-[9px] font-semibold uppercase tracking-wider", meta.color)}>
                                {query.trim() ? meta.label : "Suggested for this page"}
                              </span>
                            </div>
                            {items.map((w) => {
                              const Icon = w.icon;
                              return (
                                <button
                                  key={w.id}
                                  onClick={() => startWalkthrough(w)}
                                  className="w-full flex items-center gap-2.5 px-4 py-2 text-left hover:bg-secondary/40 transition-colors group"
                                >
                                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                                    <Icon className="w-3.5 h-3.5 text-primary" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-foreground truncate">{w.title}</p>
                                    <p className="text-[10px] text-muted-foreground truncate">{w.description}</p>
                                  </div>
                                  <span className="text-[9px] text-muted-foreground/40 shrink-0">
                                    {w.steps.length} steps
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* Footer */}
                <div className="border-t border-border/20 px-3 py-2 flex items-center gap-3">
                  <button
                    onClick={() => { setChatOpen(true); }}
                    className="flex items-center gap-1.5 text-[10px] text-primary hover:text-primary/80 transition-colors"
                  >
                    <MessageCircle className="w-3 h-3" />
                    Ask Glass AI
                  </button>
                  <span className="flex-1" />
                  <span className="text-[9px] text-muted-foreground/40 flex items-center gap-1">
                    <kbd className="px-1 py-0.5 rounded bg-secondary/60 text-foreground font-mono text-[8px]">?</kbd> toggle
                  </span>
                  <span className="text-[9px] text-primary/40 flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5" /> Glass Layer™
                  </span>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery="Help me with this page"
      />
    </>
  );
}

// ─── SVG spotlight mask ──────────────────────────────────────────────────
function buildSpotlightMask(targets: HighlightTarget[]): string {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 6;
  const r = 6;
  let path = `M0,0 H${vw} V${vh} H0 Z `;
  for (const { rect } of targets) {
    const x = rect.left - pad;
    const y = rect.top - pad;
    const w = rect.width + pad * 2;
    const h = rect.height + pad * 2;
    path += `M${x + r},${y} `;
    path += `H${x + w - r} Q${x + w},${y} ${x + w},${y + r} `;
    path += `V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} `;
    path += `H${x + r} Q${x},${y + h} ${x},${y + h - r} `;
    path += `V${y + r} Q${x},${y} ${x + r},${y} Z `;
  }
  return path;
}

// ─── Exports ─────────────────────────────────────────────────────────────
export { WALKTHROUGHS };
export type { Walkthrough as WalkthroughType };
export function getWalkthroughById(id: string): Walkthrough | undefined {
  return WALKTHROUGHS.find((w) => w.id === id);
}
