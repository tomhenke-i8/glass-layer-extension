import { useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, X, Compass, ChevronRight, ChevronLeft,
  CheckCircle2, ArrowRight, Sparkles, Eye,
  Download, Megaphone, Settings, Users, BarChart3,
  MessageCircle, Briefcase, Terminal, Package,
  Kanban, FileText, LayoutTemplate, CreditCard,
  Brain, Trophy, Monitor, Chrome, Layout, CalendarDays,
  Share2, Play, Map, Puzzle, FolderOpen
} from "lucide-react";
import { findPageElements, type HighlightTarget } from "./PageHighlights";
import { cn } from "@/lib/utils";

// ─── Walkthrough definitions ─────────────────────────────────────────────

export interface WalkthroughStep {
  instruction: string;
  route?: string;           // Navigate here first
  selector?: string;        // CSS selector to highlight
  sidebarText?: string;     // Find sidebar item by text
  text?: string;            // Find element by text content
  description?: string;     // Rich tooltip text
  action?: "click" | "toggle" | "observe";
}

export interface Walkthrough {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  category: "navigation" | "setup" | "features" | "advanced";
  keywords: string[];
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
    steps: [
      { instruction: "Open the persona switcher at the bottom of the sidebar", sidebarText: "Professional", description: "This dropdown lets you switch between Personal, Professional, and OpenClaw views. Each persona shows different tools and uses different terminology." },
      { instruction: "Select 'OpenClaw' from the dropdown", text: "OpenClaw", description: "OpenClaw mode exposes every module, uses technical labels, and defaults to Advanced view. Same engine underneath — just no abstraction." },
    ],
  },
  {
    id: "toggle-advanced",
    title: "Show all tools (Advanced mode)",
    description: "Expand the sidebar to reveal all tools, insights, and settings",
    icon: Eye,
    category: "navigation",
    keywords: ["advanced", "simple", "toggle", "more", "tools", "hidden", "show", "all", "expand", "where"],
    steps: [
      { instruction: "Find the Simple/Advanced toggle at the bottom of the sidebar", sidebarText: "Simple", description: "When in 'Simple' mode, most tools are hidden to reduce clutter. This toggle reveals everything." },
      { instruction: "Click it to switch to 'Advanced' — the full sidebar will appear", description: "You'll now see Tools, Insights, and Account sections with all navigation items." },
    ],
  },
  {
    id: "find-download",
    title: "Download the app or extension",
    description: "Find where to install the browser extension or desktop app",
    icon: Download,
    category: "navigation",
    keywords: ["download", "extension", "desktop", "install", "app", "chrome", "browser", "get"],
    steps: [
      { instruction: "Make sure Advanced mode is enabled (bottom of sidebar)", sidebarText: "Simple", description: "The download link is in the Account section, which only appears in Advanced mode." },
      { instruction: "Scroll down to the 'Account' section in the sidebar", description: "The Account group contains Settings, Billing, Team, Launch HQ, Get the App, Sharing, Extension, and Roadmap." },
      { instruction: "Click 'Get the App'", sidebarText: "Get the App", route: "/download", description: "This page lets you download the Chrome extension and desktop apps for Windows and Mac." },
    ],
  },
  // ─ Setup: Extension Installation
  {
    id: "install-extension",
    title: "Install the Chrome extension (step by step)",
    description: "Visual walkthrough of sideloading the Glass AI extension",
    icon: Chrome,
    category: "setup",
    keywords: ["install", "extension", "chrome", "sideload", "load unpacked", "developer mode", "how", "help"],
    steps: [
      {
        instruction: "Click 'Download Extension' on this page",
        route: "/extension",
        text: "Download Extension",
        description: "This downloads a .zip file containing the Glass AI extension, pre-configured with your account credentials.",
      },
      {
        instruction: "Unzip the downloaded file",
        description: "On Windows: right-click the .zip → 'Extract All'. On Mac: double-click the .zip file. You'll get a folder called 'glass-ai-extension-v…'.",
      },
      {
        instruction: "Open your browser's extension manager",
        description: "In Chrome, Edge, or Brave: type chrome://extensions in your address bar and press Enter. In Arc: go to arc://extensions.",
      },
      {
        instruction: "Enable 'Developer mode'",
        description: "Look for a toggle labeled 'Developer mode' in the top-right corner of the extensions page. Turn it ON — this allows loading extensions from a folder.",
      },
      {
        instruction: "Click 'Load unpacked'",
        description: "A new button appears after enabling Developer mode. Click it, then navigate to the unzipped folder and select it. Glass AI will appear in your extensions list!",
      },
      {
        instruction: "Pin the extension to your toolbar",
        description: "Click the puzzle-piece icon (🧩) next to your address bar, then click the pin icon next to 'Glass AI'. The Glass AI icon will now always be visible. You're all set! 🎉",
      },
    ],
  },
  // ─ Features
  {
    id: "run-campaign",
    title: "Create an outreach campaign",
    description: "Generate reports and launch influencer or business campaigns",
    icon: Megaphone,
    category: "features",
    keywords: ["campaign", "outreach", "influencer", "email", "batch", "report", "launch"],
    steps: [
      { instruction: "Navigate to Outreach in the sidebar", sidebarText: "Outreach", route: "/campaigns", description: "The Campaigns page contains the Batch Report Generator and campaign management." },
      { instruction: "Use the Batch Report Generator at the top — pick a preset tier or upload a CSV", text: "Influencer Audit Reports", description: "This generates personalized Creator Intelligence Reports as lead magnets. Choose 'Preset List' for built-in influencers or 'Upload CSV' for your own targets." },
      { instruction: "Hit 'Generate Reports' and wait for them to process", text: "Generate Reports", description: "Reports generate in the background — you can close the tab and come back. Each report gets a shareable link." },
      { instruction: "Scroll down to deploy a campaign template or create a new campaign", text: "New Campaign", description: "Campaign templates have pre-written multi-touch sequences. You can set autonomy mode (Guardian, Co-pilot, or Autopilot) for each campaign." },
    ],
  },
  {
    id: "manage-pipeline",
    title: "View and manage your sales pipeline",
    description: "See deals, stages, and contact activity",
    icon: Kanban,
    category: "features",
    keywords: ["pipeline", "deals", "sales", "crm", "contacts", "kanban", "stages"],
    steps: [
      { instruction: "Enable Advanced mode if not already visible", sidebarText: "Simple" },
      { instruction: "Click 'Pipeline' in the Tools section", sidebarText: "Pipeline", route: "/deals", description: "The pipeline shows all your deals organized by stage — Lead, Qualified, Proposal, Negotiation, Won, Lost." },
      { instruction: "Click any deal to see details, or use the '+ New Deal' button to create one", description: "Deals can be linked to contacts, companies, and bookings. The agent can also auto-create deals from campaign replies." },
    ],
  },
  {
    id: "product-studio",
    title: "Sell reports with Product Studio",
    description: "Create sellable intelligence products and get paid via Stripe",
    icon: Package,
    category: "features",
    keywords: ["product", "studio", "sell", "report", "stripe", "monetize", "revenue", "storefront"],
    steps: [
      { instruction: "Click 'Product Studio' in the sidebar", sidebarText: "Product Studio", route: "/products", description: "Product Studio lets you turn any AI-generated report into a sellable product with a one-click checkout." },
      { instruction: "Create a new product or select an existing report to sell", description: "Set your price, customize the landing page, and generate a shareable payment link. You keep 75% of every sale." },
    ],
  },
  // ─ Setup
  {
    id: "setup-email",
    title: "Set up email infrastructure",
    description: "Configure domains, identities, and warming for outreach",
    icon: FileText,
    category: "setup",
    keywords: ["email", "domain", "smtp", "warming", "setup", "configure", "mailcow", "identity"],
    steps: [
      { instruction: "Go to Settings", sidebarText: "Settings", route: "/settings", description: "Email configuration is managed from the Settings page." },
      { instruction: "Scroll to the Email section to see your domains and warming status", text: "Email", description: "Here you can add domains, create sender identities, and monitor warming scores. Identities need a warming score of 40+ before high-volume sending." },
    ],
  },
  {
    id: "change-persona",
    title: "Switch between Personal and Professional",
    description: "Change your persona to see different tools and layouts",
    icon: Briefcase,
    category: "setup",
    keywords: ["persona", "personal", "professional", "switch", "mode", "view"],
    steps: [
      { instruction: "Find the persona switcher at the bottom of the sidebar", sidebarText: "Professional", description: "The current persona name appears here with a dropdown icon." },
      { instruction: "Click it and choose your desired persona", description: "Personal = life management. Professional = CRM/outreach. OpenClaw = everything exposed. You can switch anytime." },
    ],
  },
  // ─ Advanced
  {
    id: "view-agent-ops",
    title: "Monitor agent runs and history",
    description: "See what your agent has done and review past runs",
    icon: BarChart3,
    category: "advanced",
    keywords: ["agent", "runs", "history", "monitor", "ops", "activity"],
    steps: [
      { instruction: "Enable Advanced mode in the sidebar", sidebarText: "Simple" },
      { instruction: "Open 'Agent Ops' under the Insights section", sidebarText: "Agent Ops", route: "/agent/ops", description: "This shows all agent runs with their status, step counts, and results." },
    ],
  },
  {
    id: "booking-calendar",
    title: "Set up booking pages",
    description: "Create a public booking page for scheduling calls",
    icon: CalendarDays,
    category: "setup",
    keywords: ["booking", "calendar", "schedule", "meeting", "call", "availability"],
    steps: [
      { instruction: "Click 'Calendar' in the sidebar", sidebarText: "Calendar", route: "/bookings", description: "The Calendar page manages your booking pages and upcoming meetings." },
      { instruction: "Create a booking page with your availability, duration, and buffer time", description: "Each booking page gets a public link you can share. Bookings can auto-create deals in your pipeline." },
    ],
  },
  {
    id: "marketplace-agents",
    title: "Browse and install community agents",
    description: "Find pre-built agent workflows in the Marketplace",
    icon: Package,
    category: "features",
    keywords: ["marketplace", "community", "agents", "install", "browse", "workflows"],
    steps: [
      { instruction: "Click 'Marketplace' in the sidebar", sidebarText: "Marketplace", route: "/marketplace", description: "The Marketplace has community-built agent templates you can install with one click." },
      { instruction: "Browse by category or search for specific capabilities", description: "Installed agents appear in your workflow library and can be customized." },
    ],
  },
];
// ─── Category labels ─────────────────────────────────────────────────────

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  navigation: { label: "Finding Things", color: "text-primary" },
  setup: { label: "Setup & Config", color: "text-green-500" },
  features: { label: "Features & Tools", color: "text-blue-500" },
  advanced: { label: "Power User", color: "text-orange-500" },
};

// ─── Main Component ──────────────────────────────────────────────────────

interface VisualGuidanceProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function VisualGuidance({ isOpen, onClose }: VisualGuidanceProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [activeWalkthrough, setActiveWalkthrough] = useState<Walkthrough | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [highlightTargets, setHighlightTargets] = useState<HighlightTarget[]>([]);

  // Listen for external trigger events (e.g. "Show Me" buttons on pages)
  useEffect(() => {
    const handler = (e: CustomEvent<{ walkthroughId: string }>) => {
      const w = WALKTHROUGHS.find((wt) => wt.id === e.detail.walkthroughId);
      if (w) {
        setActiveWalkthrough(w);
        setCurrentStep(0);
        const firstStep = w.steps[0];
        if (firstStep.route && location.pathname !== firstStep.route) {
          navigate(firstStep.route);
        }
      }
    };
    window.addEventListener("start-walkthrough", handler as EventListener);
    return () => window.removeEventListener("start-walkthrough", handler as EventListener);
  }, [navigate, location.pathname]);

  // Filter walkthroughs by search
  const filtered = useMemo(() => {
    if (!query.trim()) return WALKTHROUGHS;
    const q = query.toLowerCase();
    return WALKTHROUGHS.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.keywords.some((k) => k.includes(q))
    );
  }, [query]);

  // Group by category
  const grouped = useMemo(() => {
    const groups: Record<string, Walkthrough[]> = {};
    for (const w of filtered) {
      if (!groups[w.category]) groups[w.category] = [];
      groups[w.category].push(w);
    }
    return groups;
  }, [filtered]);

  // Start a walkthrough
  const startWalkthrough = (w: Walkthrough) => {
    setActiveWalkthrough(w);
    setCurrentStep(0);
    // If first step has a route, navigate
    const firstStep = w.steps[0];
    if (firstStep.route && location.pathname !== firstStep.route) {
      navigate(firstStep.route);
    }
  };

  // Highlight current step's target after a short delay (to let navigation settle)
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
        // Search sidebar for matching text
        queries.push({ text: step.sidebarText, label: step.instruction, description: step.description });
      } else if (step.text) {
        queries.push({ text: step.text, label: step.instruction, description: step.description });
      }

      if (queries.length > 0) {
        const targets = findPageElements(queries);
        setHighlightTargets(targets);
      } else {
        setHighlightTargets([]);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [activeWalkthrough, currentStep, location.pathname]);

  const nextStep = () => {
    if (!activeWalkthrough) return;
    const nextIdx = currentStep + 1;
    if (nextIdx >= activeWalkthrough.steps.length) {
      // Walkthrough complete
      setActiveWalkthrough(null);
      setCurrentStep(0);
      setHighlightTargets([]);
      return;
    }
    const step = activeWalkthrough.steps[nextIdx];
    if (step.route && location.pathname !== step.route) {
      navigate(step.route);
    }
    setCurrentStep(nextIdx);
  };

  const prevStep = () => {
    if (currentStep <= 0) return;
    const step = activeWalkthrough?.steps[currentStep - 1];
    if (step?.route && location.pathname !== step.route) {
      navigate(step.route);
    }
    setCurrentStep(currentStep - 1);
  };

  const exitWalkthrough = () => {
    setActiveWalkthrough(null);
    setCurrentStep(0);
    setHighlightTargets([]);
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeWalkthrough) exitWalkthrough();
        else if (isOpen) onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, activeWalkthrough, onClose]);

  // ─── Active walkthrough step overlay ───────────────────────────────────
  if (activeWalkthrough) {
    const step = activeWalkthrough.steps[currentStep];
    const isLast = currentStep === activeWalkthrough.steps.length - 1;
    const isFirst = currentStep === 0;

    return createPortal(
      <>
        {/* Spotlight mask for highlighted elements */}
        {highlightTargets.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[9998]"
            style={{ pointerEvents: "none" }}
          >
            <svg className="fixed inset-0 w-full h-full" style={{ pointerEvents: "auto" }} onClick={nextStep}>
              <path
                d={buildSpotlightMask(highlightTargets)}
                fill="rgba(0,0,0,0.5)"
                fillRule="evenodd"
              />
            </svg>

            {/* Pulse border on highlighted element */}
            {highlightTargets.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="fixed rounded-lg"
                style={{
                  top: t.rect.top - 6,
                  left: t.rect.left - 6,
                  width: t.rect.width + 12,
                  height: t.rect.height + 12,
                  border: "3px solid hsl(var(--primary))",
                  boxShadow: "0 0 0 4px hsl(var(--primary) / 0.15), 0 0 30px hsl(var(--primary) / 0.3)",
                  pointerEvents: "none",
                  animation: "glass-highlight-pulse 2s ease-in-out infinite",
                }}
              />
            ))}
          </motion.div>
        )}

        {/* Step card — bottom center */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10001] w-full max-w-md mx-4"
        >
          <div
            className="rounded-2xl border overflow-hidden"
            style={{
              background: "rgba(15, 18, 25, 0.95)",
              backdropFilter: "blur(24px) saturate(1.4)",
              borderColor: "hsl(var(--primary) / 0.3)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05), 0 0 40px hsl(var(--primary) / 0.1)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 pt-3 pb-1">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-white/80">{activeWalkthrough.title}</span>
              </div>
              <button onClick={exitWalkthrough} className="text-white/40 hover:text-white/80 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress dots */}
            <div className="flex gap-1.5 px-4 pt-1 pb-2">
              {activeWalkthrough.steps.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-1 rounded-full flex-1 transition-colors",
                    i < currentStep ? "bg-primary" : i === currentStep ? "bg-primary animate-pulse" : "bg-white/10"
                  )}
                />
              ))}
            </div>

            {/* Step content */}
            <div className="px-4 pb-2">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold shrink-0"
                  style={{
                    background: "hsl(var(--primary))",
                    color: "hsl(var(--primary-foreground))",
                  }}
                >
                  {currentStep + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white">{step.instruction}</p>
                  {step.description && (
                    <p className="text-xs text-white/60 mt-1 leading-relaxed">{step.description}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
              <button
                onClick={prevStep}
                disabled={isFirst}
                className="flex items-center gap-1 text-xs text-white/50 hover:text-white/80 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <span className="text-[10px] text-white/30">
                Step {currentStep + 1} of {activeWalkthrough.steps.length}
              </span>
              <button
                onClick={nextStep}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
              >
                {isLast ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Done
                  </>
                ) : (
                  <>
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </>,
      document.body
    );
  }

  // ─── Search overlay ────────────────────────────────────────────────────
  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="visual-guidance-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[9999] flex items-start justify-center pt-[12vh]"
        onClick={onClose}
      >
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg mx-4 rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
            <Compass className="w-5 h-5 text-primary" />
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-foreground">Visual Guidance</h2>
              <p className="text-[10px] text-muted-foreground">Search for anything — I'll walk you through it step by step</p>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search */}
          <div className="flex items-center gap-3 px-4 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 'download extension', 'switch to openclaw', 'run campaign'…"
              className="flex-1 py-3 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>

          {/* Results */}
          <div className="max-h-[50vh] overflow-y-auto">
            {Object.entries(grouped).length === 0 ? (
              <div className="p-8 text-center">
                <Sparkles className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No guides match "{query}"</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Try: "download", "campaign", "openclaw", "pipeline"</p>
              </div>
            ) : (
              Object.entries(grouped).map(([category, items]) => {
                const meta = CATEGORY_META[category] || { label: category, color: "text-muted-foreground" };
                return (
                  <div key={category}>
                    <div className="px-4 pt-3 pb-1">
                      <span className={cn("text-[10px] font-semibold uppercase tracking-wider", meta.color)}>
                        {meta.label}
                      </span>
                    </div>
                    {items.map((w) => {
                      const Icon = w.icon;
                      return (
                        <button
                          key={w.id}
                          onClick={() => {
                            onClose();
                            startWalkthrough(w);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary/60 transition-colors group"
                        >
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors shrink-0">
                            <Icon className="w-4 h-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{w.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{w.description}</p>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-muted-foreground/60 shrink-0">
                            {w.steps.length} steps
                            <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border px-4 py-2 flex items-center gap-4 text-[10px] text-muted-foreground">
            <span><kbd className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono">?</kbd> Toggle</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-secondary text-foreground font-mono">Esc</kbd> Close</span>
            <span className="ml-auto text-primary/60 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Glass Layer™
            </span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

// ─── Helper: build SVG spotlight mask ────────────────────────────────────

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

// ─── Export walkthroughs for external use ─────────────────────────────────
export { WALKTHROUGHS };

// ─── Helper to find a walkthrough by ID ──────────────────────────────────
export function getWalkthroughById(id: string): Walkthrough | undefined {
  return WALKTHROUGHS.find((w) => w.id === id);
}
