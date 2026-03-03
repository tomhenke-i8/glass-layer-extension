import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Send,
  ArrowRight,
  FileText,
  Search,
  Download,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ── Types ─────────────────────────────────────────────── */

interface PageElement {
  id: string;
  label: string;
  type: "link" | "button" | "input" | "text" | "avatar" | "heading" | "bar" | "icon" | "search-result";
  x: number;
  y: number;
  w: number;
  h?: number;
  isTarget?: boolean;
  sub?: string; // subtitle / secondary text
}

interface SimPage {
  url: string;
  siteName: string;
  bgColor?: string;
  elements: PageElement[];
}

interface SimStep {
  pageIndex: number;
  targetId: string;
  coachText: string;
  coachTip?: string;
  actionLabel: string;
  confidence: number;
}

/* ── IRS.gov Scenario Data ─────────────────────────────── */

const pages: SimPage[] = [
  // Page 0: IRS.gov Homepage
  {
    url: "irs.gov",
    siteName: "IRS",
    elements: [
      { id: "irs-logo", label: "IRS", type: "heading", x: 3, y: 2, w: 8 },
      { id: "irs-title", label: "Internal Revenue Service", type: "text", x: 12, y: 2.5, w: 30 },
      { id: "nav-file", label: "File", type: "link", x: 3, y: 10, w: 8 },
      { id: "nav-pay", label: "Pay", type: "link", x: 12, y: 10, w: 8 },
      { id: "nav-refunds", label: "Refunds", type: "link", x: 21, y: 10, w: 10 },
      { id: "nav-credits", label: "Credits & Deductions", type: "link", x: 32, y: 10, w: 18 },
      { id: "nav-forms", label: "Forms & Instructions", type: "link", x: 52, y: 10, w: 18 },
      { id: "search-bar", label: "Search IRS.gov...", type: "input", x: 55, y: 2, w: 35, isTarget: true },
      { id: "hero-bar", label: "", type: "bar", x: 3, y: 17, w: 94, h: 22 },
      { id: "hero-text", label: "Filing Season is Here", type: "heading", x: 6, y: 20, w: 40 },
      { id: "hero-sub", label: "Get your refund faster. File electronically.", type: "text", x: 6, y: 27, w: 45 },
      { id: "card1", label: "Get Your Refund Status", type: "button", x: 3, y: 44, w: 28, h: 14 },
      { id: "card2", label: "Make a Payment", type: "button", x: 35, y: 44, w: 28, h: 14 },
      { id: "card3", label: "Find a Form", type: "button", x: 67, y: 44, w: 28, h: 14 },
      { id: "news-label", label: "News & Updates", type: "heading", x: 3, y: 64, w: 25 },
      { id: "news1", label: "", type: "bar", x: 3, y: 70, w: 45, h: 10 },
      { id: "news2", label: "", type: "bar", x: 52, y: 70, w: 45, h: 10 },
      { id: "tools-label", label: "Tools", type: "heading", x: 3, y: 84, w: 15 },
      { id: "tool1", label: "", type: "bar", x: 3, y: 90, w: 20, h: 8 },
      { id: "tool2", label: "", type: "bar", x: 26, y: 90, w: 20, h: 8 },
    ],
  },
  // Page 1: IRS Search Results
  {
    url: "irs.gov/search?q=Form+7004",
    siteName: "IRS",
    elements: [
      { id: "irs-logo2", label: "IRS", type: "heading", x: 3, y: 2, w: 8 },
      { id: "search-bar2", label: "Form 7004", type: "input", x: 30, y: 2, w: 50 },
      { id: "results-label", label: 'Results for "Form 7004"', type: "heading", x: 3, y: 12, w: 50 },
      { id: "result-count", label: "About 124 results", type: "text", x: 3, y: 18, w: 30 },
      {
        id: "result-1",
        label: "Form 7004 — Application for Automatic Extension of Time",
        type: "search-result",
        x: 3,
        y: 24,
        w: 75,
        h: 14,
        isTarget: true,
        sub: "Use Form 7004 to request an automatic extension of time to file certain business income tax, information, and other returns.",
      },
      {
        id: "result-2",
        label: "Instructions for Form 7004 (Rev. December 2023)",
        type: "search-result",
        x: 3,
        y: 42,
        w: 75,
        h: 14,
        sub: "General instructions, specific instructions, and tables for completing Form 7004.",
      },
      {
        id: "result-3",
        label: "About Form 7004, Application for Automatic Extension",
        type: "search-result",
        x: 3,
        y: 60,
        w: 75,
        h: 14,
        sub: "Information about Form 7004, including recent updates, related forms and instructions.",
      },
      { id: "sidebar-label", label: "Related Topics", type: "heading", x: 80, y: 24, w: 18 },
      { id: "sidebar1", label: "", type: "bar", x: 80, y: 30, w: 18, h: 8 },
      { id: "sidebar2", label: "", type: "bar", x: 80, y: 40, w: 18, h: 8 },
    ],
  },
  // Page 2: Form 7004 Detail Page
  {
    url: "irs.gov/forms-pubs/about-form-7004",
    siteName: "IRS",
    elements: [
      { id: "irs-logo3", label: "IRS", type: "heading", x: 3, y: 2, w: 8 },
      { id: "breadcrumb", label: "Home > Forms & Instructions > Form 7004", type: "text", x: 3, y: 9, w: 60 },
      { id: "form-title", label: "About Form 7004", type: "heading", x: 3, y: 16, w: 70 },
      { id: "form-subtitle", label: "Application for Automatic Extension of Time To File Certain Business Income Tax, Information, and Other Returns", type: "text", x: 3, y: 23, w: 70 },
      { id: "current-rev", label: "Current Revision: Rev. December 2023", type: "text", x: 3, y: 32, w: 40 },
      {
        id: "download-pdf",
        label: "⬇ Download Form 7004 (PDF)",
        type: "button",
        x: 3,
        y: 38,
        w: 35,
        h: 8,
        isTarget: true,
      },
      { id: "instructions-link", label: "📄 Instructions for Form 7004", type: "link", x: 3, y: 50, w: 35 },
      { id: "info-heading", label: "Information", type: "heading", x: 3, y: 60, w: 20 },
      { id: "info-text", label: "Use Form 7004 to request an automatic extension of time to file certain business income tax returns. S-Corporations (Form 1120-S) receive a 6-month automatic extension.", type: "text", x: 3, y: 66, w: 70 },
      { id: "related-heading", label: "Related Forms", type: "heading", x: 3, y: 80, w: 20 },
      { id: "related1", label: "Form 1120-S", type: "link", x: 3, y: 86, w: 15 },
      { id: "related2", label: "Form 1065", type: "link", x: 20, y: 86, w: 15 },
      { id: "related3", label: "Form 1120", type: "link", x: 37, y: 86, w: 15 },
    ],
  },
  // Page 3: Success / Post-download
  {
    url: "irs.gov/forms-pubs/about-form-7004",
    siteName: "IRS",
    elements: [
      { id: "irs-logo4", label: "IRS", type: "heading", x: 3, y: 2, w: 8 },
      { id: "breadcrumb2", label: "Home > Forms & Instructions > Form 7004", type: "text", x: 3, y: 9, w: 60 },
      { id: "form-title2", label: "About Form 7004", type: "heading", x: 3, y: 16, w: 70 },
      { id: "download-done", label: "✅ Form 7004 Downloaded", type: "text", x: 3, y: 26, w: 35 },
      { id: "instructions-btn", label: "📄 View Instructions for Form 7004", type: "button", x: 3, y: 34, w: 40, h: 8, isTarget: true },
      { id: "filing-info", label: "Filing deadline for S-Corps (Form 1120-S): March 15, 2026", type: "text", x: 3, y: 48, w: 65 },
      { id: "efile-info", label: "You can e-file Form 7004 through IRS-approved e-file providers or mail it to the appropriate IRS service center.", type: "text", x: 3, y: 56, w: 70 },
      { id: "related-heading2", label: "Next Steps", type: "heading", x: 3, y: 70, w: 20 },
      { id: "next1", label: "Find an e-file provider", type: "link", x: 3, y: 77, w: 25 },
      { id: "next2", label: "Mailing addresses", type: "link", x: 30, y: 77, w: 20 },
    ],
  },
];

const simSteps: SimStep[] = [
  {
    pageIndex: 0,
    targetId: "search-bar",
    coachText: "Let's find Form 7004. Click the search bar and I'll type it for you.",
    actionLabel: "Type",
    confidence: 97,
  },
  {
    pageIndex: 1,
    targetId: "result-1",
    coachText: 'This is the correct form — "Application for Automatic Extension of Time." Click to open it.',
    coachTip: "💡 Tip: The other results are instructions and overview pages — this link gets you to the actual form.",
    actionLabel: "Click",
    confidence: 95,
  },
  {
    pageIndex: 2,
    targetId: "download-pdf",
    coachText: "Click here to download the official Form 7004 PDF.",
    coachTip: "💡 For S-corps, this form grants an automatic 6-month extension. You'll fill out Part I with your business info.",
    actionLabel: "Download",
    confidence: 98,
  },
  {
    pageIndex: 3,
    targetId: "instructions-btn",
    coachText: "Form downloaded! Now let's check the instructions to find your filing deadline and mailing address.",
    coachTip: "💡 Your S-corp filing deadline is March 15. You can e-file or mail the completed form.",
    actionLabel: "Click",
    confidence: 93,
  },
];

/* ── Chat message types ────────────────────────────────── */

interface ChatMessage {
  role: "user" | "ai";
  text: string;
  showButton?: boolean;
}

/* ── Sub-components ────────────────────────────────────── */

const MockElement = ({
  el,
  isHighlighted,
}: {
  el: PageElement;
  isHighlighted: boolean;
}) => {
  const base: React.CSSProperties = {
    position: "absolute",
    left: `${el.x}%`,
    top: `${el.y}%`,
    width: `${el.w}%`,
    height: el.h ? `${el.h}%` : undefined,
  };

  const highlightRing = isHighlighted
    ? "ring-2 ring-primary ring-offset-1 ring-offset-card z-20"
    : "";

  if (el.type === "bar") {
    return (
      <div
        style={base}
        className={`rounded-lg bg-muted/40 ${highlightRing}`}
      />
    );
  }

  if (el.type === "search-result") {
    return (
      <div
        style={base}
        className={`rounded-lg border border-border bg-card/50 p-2 md:p-3 cursor-pointer hover:bg-muted/30 transition-colors ${highlightRing}`}
      >
        <p className="text-[10px] md:text-xs font-medium text-primary truncate">{el.label}</p>
        {el.sub && (
          <p className="text-[8px] md:text-[10px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{el.sub}</p>
        )}
      </div>
    );
  }

  if (el.type === "heading") {
    return (
      <div
        style={base}
        className={`text-[10px] md:text-sm font-bold text-foreground truncate ${highlightRing} rounded px-1`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "button") {
    return (
      <div
        style={base}
        className={`rounded-md text-[9px] md:text-xs font-medium flex items-center justify-center px-2 py-1 truncate transition-all bg-secondary text-foreground border border-border ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "input") {
    return (
      <div
        style={base}
        className={`rounded-md bg-muted/30 border border-border text-[9px] md:text-xs text-muted-foreground flex items-center px-2 py-1 ${highlightRing}`}
      >
        <Search className="w-3 h-3 mr-1 shrink-0 opacity-50" />
        {el.label}
      </div>
    );
  }

  if (el.type === "link") {
    return (
      <div
        style={base}
        className={`text-[9px] md:text-xs text-primary/80 hover:text-primary cursor-pointer truncate rounded px-1 underline decoration-primary/30 ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  return (
    <div
      style={base}
      className={`text-[9px] md:text-xs text-muted-foreground rounded px-1 leading-relaxed ${highlightRing}`}
    >
      {el.label}
    </div>
  );
};

const PulseRing = ({ el }: { el: PageElement }) => (
  <motion.div
    className="absolute border-2 border-primary rounded-lg pointer-events-none z-10"
    style={{
      left: `${el.x - 1}%`,
      top: `${el.y - 1}%`,
      width: `${el.w + 2}%`,
      height: el.h ? `${el.h + 2}%` : "auto",
      padding: el.h ? 0 : "0.5rem",
    }}
    animate={{
      scale: [1, 1.06, 1],
      opacity: [0.8, 1, 0.8],
    }}
    transition={{ duration: 1.5, repeat: Infinity }}
  />
);

const CoachOverlay = ({
  step,
  stepIndex,
  total,
}: {
  step: SimStep;
  stepIndex: number;
  total: number;
}) => (
  <motion.div
    className="absolute top-2 right-2 w-48 md:w-60 rounded-xl border border-primary/40 bg-card/95 backdrop-blur-md p-2.5 md:p-3 shadow-2xl z-30"
    initial={{ opacity: 0, y: -10, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 10, scale: 0.95 }}
    transition={{ duration: 0.3 }}
  >
    <div className="flex items-center gap-2 mb-1.5">
      <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
        <Sparkles className="w-3 h-3 text-primary-foreground" />
      </div>
      <span className="font-semibold text-xs text-foreground">UniCoach</span>
    </div>
    <p className="text-[10px] md:text-xs text-muted-foreground mb-1.5 leading-relaxed">
      {step.coachText}
    </p>
    {step.coachTip && (
      <p className="text-[9px] md:text-[10px] text-accent/80 mb-1.5 leading-relaxed italic">
        {step.coachTip}
      </p>
    )}
    <div className="flex gap-1.5 flex-wrap">
      <span className="px-2 py-0.5 rounded bg-primary/20 text-[9px] md:text-[10px] text-primary font-medium">
        Step {stepIndex + 1} of {total}
      </span>
      <span className="px-2 py-0.5 rounded bg-success/20 text-[9px] md:text-[10px] text-success font-medium">
        {step.confidence}%
      </span>
    </div>
  </motion.div>
);

/* ── Main Component ────────────────────────────────────── */

type Phase = "chat" | "ai-typing" | "ready" | "running" | "done";

export default function LiveWalkthrough() {
  const [phase, setPhase] = useState<Phase>("chat");
  const [currentStep, setCurrentStep] = useState(0);
  const [clicking, setClicking] = useState(false);
  const [showCoach, setShowCoach] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userTyped, setUserTyped] = useState("");
  const [aiTyping, setAiTyping] = useState("");

  const userGoal = "I need to file a tax extension for my S-corp";
  const aiResponse =
    'You need IRS Form 7004 — "Application for Automatic Extension of Time To File Certain Business Income Tax Returns." I\'ll guide you step-by-step on IRS.gov to find, download, and understand this form.';

  const reset = useCallback(() => {
    setPhase("chat");
    setCurrentStep(0);
    setClicking(false);
    setShowCoach(false);
    setChatMessages([]);
    setUserTyped("");
    setAiTyping("");
  }, []);

  // Phase: chat — auto-type user message
  useEffect(() => {
    if (phase !== "chat") return;
    if (userTyped.length < userGoal.length) {
      const t = setTimeout(
        () => setUserTyped(userGoal.slice(0, userTyped.length + 1)),
        35 + Math.random() * 25
      );
      return () => clearTimeout(t);
    }
    // User done typing → send message
    const t = setTimeout(() => {
      setChatMessages([{ role: "user", text: userGoal }]);
      setPhase("ai-typing");
    }, 600);
    return () => clearTimeout(t);
  }, [phase, userTyped]);

  // Phase: ai-typing — type out AI response
  useEffect(() => {
    if (phase !== "ai-typing") return;
    if (aiTyping.length < aiResponse.length) {
      const t = setTimeout(
        () => setAiTyping(aiResponse.slice(0, aiTyping.length + 1)),
        12 + Math.random() * 15
      );
      return () => clearTimeout(t);
    }
    // Done typing AI response → show button
    const t = setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { role: "ai", text: aiResponse, showButton: true },
      ]);
      setPhase("ready");
    }, 400);
    return () => clearTimeout(t);
  }, [phase, aiTyping]);

  // Phase: ready → user "clicks" button → auto-advance to running
  useEffect(() => {
    if (phase !== "ready") return;
    const t = setTimeout(() => setPhase("running"), 2200);
    return () => clearTimeout(t);
  }, [phase]);

  // Show coach overlay after a delay when page loads (so page renders first)
  useEffect(() => {
    if (phase !== "running") return;
    setShowCoach(false);
    const t = setTimeout(() => setShowCoach(true), 1000);
    return () => clearTimeout(t);
  }, [phase, currentStep]);

  // Phase: running — step auto-advance (waits for coach to appear first)
  useEffect(() => {
    if (phase !== "running") return;
    if (clicking || !showCoach) return;

    const clickTimer = setTimeout(() => {
      setClicking(true);
      const advanceTimer = setTimeout(() => {
        setClicking(false);
        if (currentStep < simSteps.length - 1) {
          setCurrentStep((s) => s + 1);
        } else {
          setPhase("done");
        }
      }, 1400);
      return () => clearTimeout(advanceTimer);
    }, 3600);

    return () => clearTimeout(clickTimer);
  }, [phase, currentStep, clicking, showCoach]);

  const activeStep = simSteps[currentStep];
  const activePage = pages[activeStep?.pageIndex ?? 0];
  const targetEl = activePage?.elements.find((e) => e.id === activeStep?.targetId);

  /* ── Chat UI ─────────────────────────────────────────── */
  if (phase === "chat" || phase === "ai-typing" || phase === "ready") {
    return (
      <div className="w-full max-w-3xl mx-auto">
        {/* Chat container */}
        <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-xl">
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 bg-secondary/50 border-b border-border">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">UniCoach — Task Navigator</span>
            <span className="ml-auto text-[10px] text-muted-foreground">Connected</span>
            <span className="w-2 h-2 rounded-full bg-success" />
          </div>

          {/* Messages area */}
          <div className="p-4 min-h-[280px] md:min-h-[320px] space-y-3">
            {/* Placeholder when no messages yet */}
            {chatMessages.length === 0 && phase === "chat" && (
              <div className="flex flex-col items-center justify-center h-48 text-center">
                <FileText className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">Tell UniCoach what you need to accomplish</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Example: "Cancel my subscription" or "File a tax form"</p>
              </div>
            )}

            {/* Rendered messages */}
            {chatMessages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2.5 text-xs md:text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-secondary/80 text-foreground border border-border rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                  {msg.showButton && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 }}
                      className="mt-3"
                    >
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/20 border border-primary/30 cursor-pointer hover:bg-primary/30 transition-colors">
                        <ArrowRight className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs font-semibold text-primary">Begin Guided Navigation to IRS.gov</span>
                      </div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}

            {/* AI typing indicator */}
            {phase === "ai-typing" && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="max-w-[85%] rounded-xl px-3 py-2.5 text-xs md:text-sm leading-relaxed bg-secondary/80 text-foreground border border-border rounded-bl-sm">
                  {aiTyping}
                  <span className="animate-pulse text-primary">|</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Input area */}
          <div className="px-4 py-3 border-t border-border bg-secondary/30">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border">
              <span className="text-xs md:text-sm text-foreground flex-1">
                {phase === "chat" ? (
                  <>
                    {userTyped}
                    <span className="animate-pulse text-primary">|</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Type your goal...</span>
                )}
              </span>
              <Send className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* "Auto-clicking" indicator when ready */}
        {phase === "ready" && (
          <motion.p
            className="text-center text-xs text-muted-foreground mt-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <span className="animate-pulse">Opening IRS.gov and activating Glass Layer...</span>
          </motion.p>
        )}
      </div>
    );
  }

  /* ── Browser + Guidance UI ───────────────────────────── */
  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Browser frame */}
      <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-xl">
        {/* Chrome bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-secondary/50 border-b border-border">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-accent/60" />
            <div className="w-2.5 h-2.5 rounded-full bg-success/60" />
          </div>
          <div className="flex-1 mx-2 h-6 rounded-md bg-muted/50 flex items-center px-3">
            <AnimatePresence mode="wait">
              <motion.span
                key={activePage?.url}
                className="text-[10px] text-muted-foreground font-mono"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                https://{activePage?.url}
              </motion.span>
            </AnimatePresence>
          </div>
          {/* Glass Layer indicator */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary/10 border border-primary/20">
            <Sparkles className="w-3 h-3 text-primary" />
            <span className="text-[9px] md:text-[10px] font-medium text-primary">Glass Layer Active</span>
          </div>
        </div>

        {/* Page content */}
        <div className="relative" style={{ paddingBottom: "56%" }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep?.pageIndex}
              className="absolute inset-0 bg-background/50"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.4 }}
            >
              {activePage?.elements.map((el) => (
                <MockElement
                  key={el.id}
                  el={el}
                  isHighlighted={phase === "running" && showCoach && el.id === activeStep?.targetId}
                />
              ))}

              {phase === "running" && showCoach && targetEl && !clicking && (
                <PulseRing el={targetEl} />
              )}

              {clicking && targetEl && (
                <motion.div
                  className="absolute rounded-full bg-primary/30 pointer-events-none z-20"
                  style={{
                    left: `${targetEl.x + targetEl.w / 2 - 2}%`,
                    top: `${targetEl.y + (targetEl.h ? targetEl.h / 2 : 2)}%`,
                    width: "4%",
                    height: "4%",
                  }}
                  initial={{ scale: 0, opacity: 1 }}
                  animate={{ scale: 3, opacity: 0 }}
                  transition={{ duration: 0.6 }}
                />
              )}

              {phase === "running" && showCoach && !clicking && (
                <CoachOverlay
                  step={activeStep}
                  stepIndex={currentStep}
                  total={simSteps.length}
                />
              )}

              {/* Done overlay */}
              {phase === "done" && (
                <motion.div
                  className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-30"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 12 }}
                    className="flex flex-col items-center gap-3"
                  >
                    <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center">
                      <CheckCircle2 className="w-10 h-10 text-success" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">Task Complete!</h3>
                    <p className="text-sm text-muted-foreground text-center max-w-sm">
                      Form 7004 found and downloaded. Filing deadline and next steps identified — all in 4 guided steps across IRS.gov.
                    </p>
                    <div className="flex gap-3 mt-2 text-xs flex-wrap justify-center">
                      <div className="px-3 py-1.5 rounded-md bg-primary/10 text-primary font-medium flex items-center gap-1.5">
                        <Download className="w-3 h-3" />
                        Form downloaded
                      </div>
                      <div className="px-3 py-1.5 rounded-md bg-accent/10 text-accent font-medium flex items-center gap-1.5">
                        <Clock className="w-3 h-3" />
                        ~8 min saved
                      </div>
                      <div className="px-3 py-1.5 rounded-md bg-success/10 text-success font-medium flex items-center gap-1.5">
                        <FileText className="w-3 h-3" />
                        4 pages navigated
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={reset} className="mt-3 gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Replay Demo
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Step progress */}
      {(phase === "running" || phase === "done") && (
        <div className="mt-4 flex items-center gap-2 md:gap-3">
          {simSteps.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5 md:gap-2 flex-1">
              <div
                className={`w-5 h-5 md:w-6 md:h-6 rounded-full flex items-center justify-center text-[9px] md:text-[10px] font-bold shrink-0 ${
                  i < currentStep || phase === "done"
                    ? "bg-success text-success-foreground"
                    : i === currentStep && phase === "running"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {i < currentStep || phase === "done" ? "✓" : i + 1}
              </div>
              {i < simSteps.length - 1 && (
                <div className="flex-1 h-0.5 rounded bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
                    initial={{ width: "0%" }}
                    animate={{
                      width:
                        i < currentStep || phase === "done"
                          ? "100%"
                          : i === currentStep
                          ? "50%"
                          : "0%",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
