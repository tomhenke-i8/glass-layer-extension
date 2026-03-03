import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, CheckCircle2, RotateCcw, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

/* ── Types ─────────────────────────────────────────────── */

interface PageElement {
  id: string;
  label: string;
  type: "link" | "button" | "input" | "text" | "avatar" | "heading" | "bar";
  x: number; // % from left
  y: number; // % from top
  w: number; // % width
  h?: number;
  isTarget?: boolean;
}

interface SimPage {
  url: string;
  siteName: string;
  elements: PageElement[];
}

interface SimStep {
  pageIndex: number;
  targetId: string;
  coachText: string;
  actionLabel: string;
  confidence: number;
}

/* ── Scenario data ─────────────────────────────────────── */

const pages: SimPage[] = [
  {
    url: "streamflix.com",
    siteName: "StreamFlix",
    elements: [
      { id: "logo", label: "StreamFlix", type: "heading", x: 4, y: 3, w: 20 },
      { id: "nav-home", label: "Home", type: "link", x: 30, y: 3.5, w: 8 },
      { id: "nav-shows", label: "Shows", type: "link", x: 40, y: 3.5, w: 8 },
      { id: "nav-movies", label: "Movies", type: "link", x: 50, y: 3.5, w: 10 },
      { id: "account-btn", label: "Account", type: "link", x: 82, y: 3.5, w: 14, isTarget: true },
      { id: "hero-bar", label: "", type: "bar", x: 4, y: 14, w: 92, h: 35 },
      { id: "row1-label", label: "Trending Now", type: "text", x: 4, y: 54, w: 25 },
      { id: "card1", label: "", type: "bar", x: 4, y: 60, w: 20, h: 18 },
      { id: "card2", label: "", type: "bar", x: 26, y: 60, w: 20, h: 18 },
      { id: "card3", label: "", type: "bar", x: 48, y: 60, w: 20, h: 18 },
      { id: "card4", label: "", type: "bar", x: 70, y: 60, w: 20, h: 18 },
      { id: "row2-label", label: "Continue Watching", type: "text", x: 4, y: 82, w: 30 },
      { id: "card5", label: "", type: "bar", x: 4, y: 88, w: 20, h: 10 },
      { id: "card6", label: "", type: "bar", x: 26, y: 88, w: 20, h: 10 },
    ],
  },
  {
    url: "streamflix.com/account",
    siteName: "StreamFlix",
    elements: [
      { id: "logo2", label: "StreamFlix", type: "heading", x: 4, y: 3, w: 20 },
      { id: "back", label: "← Back", type: "link", x: 82, y: 3.5, w: 14 },
      { id: "acct-title", label: "Account Settings", type: "heading", x: 4, y: 14, w: 40 },
      { id: "avatar", label: "JD", type: "avatar", x: 4, y: 24, w: 8 },
      { id: "name", label: "Jane Doe", type: "text", x: 14, y: 25, w: 25 },
      { id: "email", label: "jane@email.com", type: "text", x: 14, y: 31, w: 25 },
      { id: "plan-section", label: "Plan & Billing", type: "heading", x: 4, y: 42, w: 30 },
      { id: "plan-name", label: "Premium — $22.99/mo", type: "text", x: 4, y: 50, w: 35 },
      { id: "cancel-btn", label: "Cancel Membership", type: "button", x: 4, y: 58, w: 30, isTarget: true },
      { id: "billing-history", label: "Billing History", type: "link", x: 4, y: 68, w: 25 },
      { id: "change-plan", label: "Change Plan", type: "link", x: 4, y: 75, w: 20 },
      { id: "profiles", label: "Manage Profiles", type: "link", x: 4, y: 82, w: 25 },
    ],
  },
  {
    url: "streamflix.com/account/cancel",
    siteName: "StreamFlix",
    elements: [
      { id: "logo3", label: "StreamFlix", type: "heading", x: 4, y: 3, w: 20 },
      { id: "cancel-title", label: "Cancel Membership?", type: "heading", x: 15, y: 18, w: 70 },
      { id: "warning", label: "You'll lose access to all content on April 15, 2026.", type: "text", x: 15, y: 30, w: 70 },
      { id: "reason-label", label: "Tell us why (optional):", type: "text", x: 15, y: 42, w: 40 },
      { id: "reason-input", label: "Select a reason...", type: "input", x: 15, y: 49, w: 70 },
      { id: "keep-btn", label: "Keep Membership", type: "button", x: 15, y: 62, w: 30 },
      { id: "confirm-cancel", label: "Confirm Cancellation", type: "button", x: 50, y: 62, w: 35, isTarget: true },
      { id: "fine-print", label: "You can restart anytime.", type: "text", x: 15, y: 74, w: 70 },
    ],
  },
];

const steps: SimStep[] = [
  {
    pageIndex: 0,
    targetId: "account-btn",
    coachText: 'Click "Account" in the top-right corner',
    actionLabel: "Click",
    confidence: 97,
  },
  {
    pageIndex: 1,
    targetId: "cancel-btn",
    coachText: 'Click "Cancel Membership" under Plan & Billing',
    actionLabel: "Click",
    confidence: 95,
  },
  {
    pageIndex: 2,
    targetId: "confirm-cancel",
    coachText: 'Click "Confirm Cancellation" to complete',
    actionLabel: "Click",
    confidence: 92,
  },
];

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

  if (el.type === "avatar") {
    return (
      <div
        style={base}
        className={`rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary aspect-square ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "heading") {
    return (
      <div
        style={base}
        className={`text-xs md:text-sm font-bold text-foreground truncate ${highlightRing} rounded px-1`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "button") {
    return (
      <div
        style={base}
        className={`rounded-md text-[10px] md:text-xs font-medium flex items-center justify-center px-2 py-1 truncate transition-all ${
          el.label.includes("Cancel") || el.label.includes("Confirm")
            ? "bg-destructive/20 text-destructive border border-destructive/30"
            : "bg-secondary text-foreground border border-border"
        } ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "input") {
    return (
      <div
        style={base}
        className={`rounded-md bg-muted/30 border border-border text-[10px] md:text-xs text-muted-foreground flex items-center px-2 py-1 ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  if (el.type === "link") {
    return (
      <div
        style={base}
        className={`text-[10px] md:text-xs text-muted-foreground hover:text-foreground cursor-pointer truncate rounded px-1 ${highlightRing}`}
      >
        {el.label}
      </div>
    );
  }

  return (
    <div
      style={base}
      className={`text-[10px] md:text-xs text-muted-foreground truncate rounded px-1 ${highlightRing}`}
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
      scale: [1, 1.08, 1],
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
    className="absolute top-3 right-3 w-52 md:w-64 rounded-xl border border-primary/40 bg-card/95 backdrop-blur-md p-3 shadow-2xl z-30"
    initial={{ opacity: 0, y: -10, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: 10, scale: 0.95 }}
    transition={{ duration: 0.3 }}
  >
    <div className="flex items-center gap-2 mb-2">
      <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
        <Sparkles className="w-3 h-3 text-primary-foreground" />
      </div>
      <span className="font-semibold text-xs text-foreground">UniCoach</span>
    </div>
    <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
      {step.coachText}
    </p>
    <div className="flex gap-2 flex-wrap">
      <span className="px-2 py-0.5 rounded bg-primary/20 text-[10px] text-primary font-medium">
        Step {stepIndex + 1} of {total}
      </span>
      <span className="px-2 py-0.5 rounded bg-success/20 text-[10px] text-success font-medium">
        {step.confidence}% confident
      </span>
    </div>
  </motion.div>
);

/* ── Main Component ────────────────────────────────────── */

export default function LiveWalkthrough() {
  const [phase, setPhase] = useState<"idle" | "typing" | "running" | "done">("idle");
  const [currentStep, setCurrentStep] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [clicking, setClicking] = useState(false);

  const goalText = "Cancel my StreamFlix subscription";

  const reset = useCallback(() => {
    setPhase("idle");
    setCurrentStep(0);
    setTypedText("");
    setClicking(false);
  }, []);

  // Typing animation
  useEffect(() => {
    if (phase !== "typing") return;
    if (typedText.length < goalText.length) {
      const t = setTimeout(
        () => setTypedText(goalText.slice(0, typedText.length + 1)),
        40 + Math.random() * 30
      );
      return () => clearTimeout(t);
    }
    // Done typing → start running after a pause
    const t = setTimeout(() => setPhase("running"), 800);
    return () => clearTimeout(t);
  }, [phase, typedText]);

  // Step auto-advance
  useEffect(() => {
    if (phase !== "running") return;

    // Show highlight for a moment, then "click"
    const clickTimer = setTimeout(() => {
      setClicking(true);

      const advanceTimer = setTimeout(() => {
        setClicking(false);
        if (currentStep < steps.length - 1) {
          setCurrentStep((s) => s + 1);
        } else {
          setPhase("done");
        }
      }, 1200);

      return () => clearTimeout(advanceTimer);
    }, 2200);

    return () => clearTimeout(clickTimer);
  }, [phase, currentStep, clicking]);

  const activeStep = steps[currentStep];
  const activePage = pages[activeStep?.pageIndex ?? 0];
  const targetEl = activePage?.elements.find((e) => e.id === activeStep?.targetId);

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Goal input bar */}
      <div className="mb-4 flex items-center gap-3">
        <div className="flex-1 relative">
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-card">
            <Sparkles className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm text-foreground">
              {phase === "idle" ? (
                <span className="text-muted-foreground">What would you like to do?</span>
              ) : (
                <>
                  {typedText}
                  {phase === "typing" && (
                    <span className="animate-pulse text-primary">|</span>
                  )}
                </>
              )}
            </span>
          </div>
        </div>
        {phase === "idle" && (
          <Button size="sm" onClick={() => setPhase("typing")} className="gap-1.5">
            <Play className="w-3.5 h-3.5" />
            Play Demo
          </Button>
        )}
        {phase === "done" && (
          <Button size="sm" variant="outline" onClick={reset} className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Replay
          </Button>
        )}
      </div>

      {/* Browser frame */}
      <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-xl">
        {/* Chrome */}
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
                className="text-[11px] text-muted-foreground font-mono"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                https://{activePage?.url}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Page content */}
        <div className="relative" style={{ paddingBottom: "56%" }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep?.pageIndex}
              className="absolute inset-0"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.4 }}
            >
              {/* Render page elements */}
              {activePage?.elements.map((el) => (
                <MockElement
                  key={el.id}
                  el={el}
                  isHighlighted={
                    phase === "running" && el.id === activeStep?.targetId
                  }
                />
              ))}

              {/* Pulse ring on target */}
              {phase === "running" && targetEl && !clicking && (
                <PulseRing el={targetEl} />
              )}

              {/* Click flash */}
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

              {/* Coach overlay */}
              {phase === "running" && !clicking && (
                <CoachOverlay
                  step={activeStep}
                  stepIndex={currentStep}
                  total={steps.length}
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
                    <p className="text-sm text-muted-foreground text-center max-w-xs">
                      Membership cancelled in 3 guided steps. UniCoach saved you from hunting through 3 pages.
                    </p>
                    <div className="flex gap-4 mt-2 text-xs">
                      <div className="px-3 py-1.5 rounded-md bg-primary/10 text-primary font-medium">
                        3 steps completed
                      </div>
                      <div className="px-3 py-1.5 rounded-md bg-accent/10 text-accent font-medium">
                        ~$276/year saved
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Step progress bar */}
      {(phase === "running" || phase === "done") && (
        <div className="mt-4 flex items-center gap-3">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2 flex-1">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                  i < currentStep || phase === "done"
                    ? "bg-success text-success-foreground"
                    : i === currentStep && phase === "running"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {i < currentStep || phase === "done" ? "✓" : i + 1}
              </div>
              <span className="text-xs text-muted-foreground truncate hidden sm:inline">
                {s.coachText.split('"')[1] ?? s.actionLabel}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 rounded ${
                    i < currentStep || phase === "done" ? "bg-success" : "bg-muted"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
