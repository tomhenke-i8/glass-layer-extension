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
  ShieldCheck,
  Cpu,
  Eye,
  Brain,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { scenarios, agencyScenarios, type Scenario, type PageElement, type SimStep } from "./scenarios";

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
    return <div style={base} className={`rounded-lg bg-muted/40 ${highlightRing}`} />;
  }

  if (el.type === "card") {
    return (
      <div style={base} className={`rounded-lg border border-border bg-card/50 p-2 flex items-center justify-center ${highlightRing}`}>
        {el.label && <p className="text-[9px] md:text-xs text-foreground font-medium text-center truncate">{el.label}</p>}
      </div>
    );
  }

  if (el.type === "form-field") {
    return (
      <div style={base} className={`rounded-md border border-border bg-muted/20 p-1.5 ${highlightRing}`}>
        <p className="text-[8px] text-muted-foreground mb-0.5">{el.label}</p>
        <div className="h-4 rounded bg-muted/30 border border-border/50" />
      </div>
    );
  }

  if (el.type === "search-result") {
    return (
      <div style={base} className={`rounded-lg border border-border bg-card/50 p-2 md:p-3 cursor-pointer hover:bg-muted/30 transition-colors ${highlightRing}`}>
        <p className="text-[10px] md:text-xs font-medium text-primary truncate">{el.label}</p>
        {el.sub && <p className="text-[8px] md:text-[10px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{el.sub}</p>}
      </div>
    );
  }

  if (el.type === "heading") {
    return <div style={base} className={`text-[10px] md:text-sm font-bold text-foreground truncate ${highlightRing} rounded px-1`}>{el.label}</div>;
  }

  if (el.type === "button") {
    return (
      <div style={base} className={`rounded-md text-[9px] md:text-xs font-medium flex items-center justify-center px-2 py-1 truncate transition-all bg-secondary text-foreground border border-border ${highlightRing}`}>
        {el.label}
      </div>
    );
  }

  if (el.type === "input") {
    return (
      <div style={base} className={`rounded-md bg-muted/30 border border-border text-[9px] md:text-xs text-muted-foreground flex items-center px-2 py-1 ${highlightRing}`}>
        <Search className="w-3 h-3 mr-1 shrink-0 opacity-50" />
        {el.label}
      </div>
    );
  }

  if (el.type === "avatar") {
    return (
      <div style={base} className={`rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-[10px] font-bold text-primary ${highlightRing}`}>
        {el.label}
      </div>
    );
  }

  if (el.type === "link") {
    return (
      <div style={base} className={`text-[9px] md:text-xs text-primary/80 hover:text-primary cursor-pointer truncate rounded px-1 underline decoration-primary/30 ${highlightRing}`}>
        {el.label}
      </div>
    );
  }

  return <div style={base} className={`text-[9px] md:text-xs text-muted-foreground rounded px-1 leading-relaxed ${highlightRing}`}>{el.label}</div>;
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
    animate={{ scale: [1, 1.06, 1], opacity: [0.8, 1, 0.8] }}
    transition={{ duration: 1.5, repeat: Infinity }}
  />
);

/* ── Analysis Overlay (Sense → Analyze → Act + Watchdog) ── */

const AnalysisOverlay = ({ analysisPhase }: { analysisPhase: number }) => {
  const phases = [
    { icon: Eye, label: "Sensing DOM...", color: "text-primary" },
    { icon: Brain, label: "Analyzing intent...", color: "text-accent" },
    { icon: Activity, label: "Rendering guidance...", color: "text-success" },
  ];

  const watchdogs = [
    { label: "Logic Verifier", icon: ShieldCheck },
    { label: "Safety Check", icon: ShieldCheck },
    { label: "Domain Expert", icon: Cpu },
  ];

  return (
    <motion.div
      className="absolute top-2 right-2 w-48 md:w-56 rounded-xl border border-border/60 bg-card/90 backdrop-blur-md p-2.5 shadow-2xl z-30"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
          <Sparkles className="w-2.5 h-2.5 text-primary" />
        </div>
        <span className="font-semibold text-[10px] text-foreground">Analyzing Page</span>
      </div>

      {/* Sense → Analyze → Act phases */}
      <div className="space-y-1 mb-2">
        {phases.map((p, i) => (
          <motion.div
            key={p.label}
            className="flex items-center gap-1.5"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: analysisPhase >= i ? 1 : 0.2, x: 0 }}
            transition={{ delay: i * 0.15, duration: 0.2 }}
          >
            {analysisPhase > i ? (
              <CheckCircle2 className="w-3 h-3 text-success shrink-0" />
            ) : analysisPhase === i ? (
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                <p.icon className={`w-3 h-3 ${p.color} shrink-0`} />
              </motion.div>
            ) : (
              <p.icon className="w-3 h-3 text-muted-foreground/40 shrink-0" />
            )}
            <span className={`text-[9px] ${analysisPhase >= i ? "text-foreground" : "text-muted-foreground/40"}`}>
              {p.label}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Watchdog agents */}
      {analysisPhase >= 3 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border-t border-border/40 pt-1.5"
        >
          <p className="text-[8px] text-muted-foreground mb-1 uppercase tracking-wider">Multi-Agent Consensus</p>
          <div className="space-y-0.5">
            {watchdogs.map((w, i) => (
              <motion.div
                key={w.label}
                className="flex items-center gap-1.5"
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.12 }}
              >
                <CheckCircle2 className="w-2.5 h-2.5 text-success shrink-0" />
                <span className="text-[8px] text-foreground">{w.label}</span>
                <span className="text-[8px] text-success ml-auto">✓</span>
              </motion.div>
            ))}
          </div>
          <motion.p
            className="text-[8px] text-success font-medium mt-1"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            3/3 agents agree — guidance verified
          </motion.p>
        </motion.div>
      )}
    </motion.div>
  );
};

/* ── Coach Overlay ─────────────────────────────────────── */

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
      <span className="font-semibold text-xs text-foreground">Glass AI</span>
      <div className="ml-auto flex items-center gap-1">
        <ShieldCheck className="w-3 h-3 text-success" />
        <span className="text-[8px] text-success">Verified</span>
      </div>
    </div>
    <p className="text-[10px] md:text-xs text-muted-foreground mb-1.5 leading-relaxed">{step.coachText}</p>
    {step.coachTip && (
      <p className="text-[9px] md:text-[10px] text-accent/80 mb-1.5 leading-relaxed italic">{step.coachTip}</p>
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

/* ── Speculative Pre-computation Badge ─────────────────── */

const SpeculativeBadge = () => (
  <motion.div
    className="absolute bottom-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-accent/10 border border-accent/20 z-30"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.3 }}
  >
    <Cpu className="w-3 h-3 text-accent" />
    <span className="text-[8px] text-accent font-medium">3 tasks pre-computed for this page</span>
  </motion.div>
);

/* ── Main Component ────────────────────────────────────── */

type Phase = "pick" | "chat" | "ai-typing" | "ready" | "running" | "done";

interface ChatMessage {
  role: "user" | "ai";
  text: string;
  showButton?: boolean;
}

export default function LiveWalkthrough({ flow }: { flow?: string }) {
  const activeScenarios = flow === "agency" ? agencyScenarios : scenarios;
  const [phase, setPhase] = useState<Phase>("pick");
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [clicking, setClicking] = useState(false);
  const [showCoach, setShowCoach] = useState(false);
  const [analysisPhase, setAnalysisPhase] = useState(0);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userTyped, setUserTyped] = useState("");
  const [aiTyping, setAiTyping] = useState("");

  const scenario = selectedScenario;

  const reset = useCallback(() => {
    setPhase("pick");
    setSelectedScenario(null);
    setCurrentStep(0);
    setClicking(false);
    setShowCoach(false);
    setAnalysisPhase(0);
    setChatMessages([]);
    setUserTyped("");
    setAiTyping("");
  }, []);

  const startScenario = useCallback((s: Scenario) => {
    setSelectedScenario(s);
    setPhase("chat");
  }, []);

  // Phase: chat — auto-type user message
  useEffect(() => {
    if (phase !== "chat" || !scenario) return;
    if (userTyped.length < scenario.userGoal.length) {
      const t = setTimeout(
        () => setUserTyped(scenario.userGoal.slice(0, userTyped.length + 1)),
        30 + Math.random() * 20
      );
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setChatMessages([{ role: "user", text: scenario.userGoal }]);
      setPhase("ai-typing");
    }, 600);
    return () => clearTimeout(t);
  }, [phase, userTyped, scenario]);

  // Phase: ai-typing
  useEffect(() => {
    if (phase !== "ai-typing" || !scenario) return;
    if (aiTyping.length < scenario.aiResponse.length) {
      const t = setTimeout(
        () => setAiTyping(scenario.aiResponse.slice(0, aiTyping.length + 1)),
        12 + Math.random() * 15
      );
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { role: "ai", text: scenario.aiResponse, showButton: true },
      ]);
      setPhase("ready");
    }, 400);
    return () => clearTimeout(t);
  }, [phase, aiTyping, scenario]);

  // Phase: ready → auto-advance
  useEffect(() => {
    if (phase !== "ready") return;
    const t = setTimeout(() => setPhase("running"), 2200);
    return () => clearTimeout(t);
  }, [phase]);

  // Analysis animation (Sense → Analyze → Act → Watchdog)
  useEffect(() => {
    if (phase !== "running") return;
    setShowCoach(false);
    setAnalysisPhase(0);

    // Phase 0 → 1 → 2 → 3 (watchdog) → show coach
    const timers: NodeJS.Timeout[] = [];
    timers.push(setTimeout(() => setAnalysisPhase(1), 300));
    timers.push(setTimeout(() => setAnalysisPhase(2), 600));
    timers.push(setTimeout(() => setAnalysisPhase(3), 900));
    timers.push(setTimeout(() => {
      setAnalysisPhase(4); // triggers coach
      setShowCoach(true);
    }, 1600));

    return () => timers.forEach(clearTimeout);
  }, [phase, currentStep]);

  // Phase: running — step auto-advance
  useEffect(() => {
    if (phase !== "running" || !scenario) return;
    if (clicking || !showCoach) return;

    const clickTimer = setTimeout(() => {
      setClicking(true);
      const advanceTimer = setTimeout(() => {
        setClicking(false);
        if (currentStep < scenario.steps.length - 1) {
          setCurrentStep((s) => s + 1);
        } else {
          setPhase("done");
        }
      }, 1400);
      return () => clearTimeout(advanceTimer);
    }, 3600);

    return () => clearTimeout(clickTimer);
  }, [phase, currentStep, clicking, showCoach, scenario]);

  // Auto-start if only one scenario (agency flow)
  useEffect(() => {
    if (!scenario && activeScenarios.length === 1) {
      startScenario(activeScenarios[0]);
    }
  }, [scenario, activeScenarios, startScenario]);

  if (!scenario) {
    if (activeScenarios.length === 1) return null; // will auto-start
    // Scenario picker
    return (
      <div className="w-full max-w-4xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {activeScenarios.map((s) => (
            <motion.button
              key={s.id}
              onClick={() => startScenario(s)}
              className="group text-left p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-card/80 transition-all duration-200"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="text-2xl mb-2">{s.emoji}</div>
              <h3 className="text-sm font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                {s.label}
              </h3>
              <p className="text-[11px] text-muted-foreground leading-relaxed">{s.shortDesc}</p>
            </motion.button>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground mt-4">
          Pick a scenario to watch the Universal Task Engine in action
        </p>
      </div>
    );
  }

  const activeStep = scenario.steps[currentStep];
  const activePage = scenario.pages[activeStep?.pageIndex ?? 0];
  const targetEl = activePage?.elements.find((e) => e.id === activeStep?.targetId);

  /* ── Chat UI ─────────────────────────────────────────── */
  if (phase === "chat" || phase === "ai-typing" || phase === "ready") {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-xl">
          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 bg-secondary/50 border-b border-border">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">Glass AI — Task Navigator</span>
            <span className="ml-auto text-[10px] text-muted-foreground">Connected</span>
            <span className="w-2 h-2 rounded-full bg-success" />
          </div>

          {/* Messages */}
          <div className="p-4 min-h-[280px] md:min-h-[320px] space-y-3">
            {chatMessages.length === 0 && phase === "chat" && (
              <div className="flex flex-col items-center justify-center h-48 text-center">
                <FileText className="w-10 h-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">Tell Glass AI what you need to accomplish</p>
                <p className="text-xs text-muted-foreground/60 mt-1">{scenario.shortDesc}</p>
              </div>
            )}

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
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="mt-3">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/20 border border-primary/30 cursor-pointer hover:bg-primary/30 transition-colors">
                        <ArrowRight className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs font-semibold text-primary">{scenario.navButtonLabel}</span>
                      </div>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}

            {phase === "ai-typing" && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start">
                <div className="max-w-[85%] rounded-xl px-3 py-2.5 text-xs md:text-sm leading-relaxed bg-secondary/80 text-foreground border border-border rounded-bl-sm">
                  {aiTyping}
                  <span className="animate-pulse text-primary">|</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* Input */}
          <div className="px-4 py-3 border-t border-border bg-secondary/30">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border">
              <span className="text-xs md:text-sm text-foreground flex-1">
                {phase === "chat" ? (
                  <>{userTyped}<span className="animate-pulse text-primary">|</span></>
                ) : (
                  <span className="text-muted-foreground">Type your goal...</span>
                )}
              </span>
              <Send className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        {phase === "ready" && (
          <motion.p className="text-center text-xs text-muted-foreground mt-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <span className="animate-pulse">Activating Glass Layer...</span>
          </motion.p>
        )}

        <button onClick={reset} className="mt-3 mx-auto block text-[10px] text-muted-foreground hover:text-foreground transition-colors underline">
          ← Choose a different scenario
        </button>
      </div>
    );
  }

  /* ── Browser + Guidance UI ───────────────────────────── */
  return (
    <div className="w-full max-w-4xl mx-auto">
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
              {/* Theater Spotlight — dims everything, cuts out the target */}
              {phase === "running" && showCoach && targetEl && !clicking && (
                <svg className="absolute inset-0 w-full h-full z-10 pointer-events-none" style={{ mixBlendMode: "normal" }}>
                  <defs>
                    <mask id={`spotlight-mask-${currentStep}`}>
                      <rect width="100%" height="100%" fill="white" />
                      <rect
                        x={`${targetEl.x - 2}%`}
                        y={`${targetEl.y - 2}%`}
                        width={`${targetEl.w + 4}%`}
                        height={`${(targetEl.h || 6) + 4}%`}
                        rx="8"
                        fill="black"
                      />
                    </mask>
                    <filter id="glow-filter">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <rect
                    width="100%"
                    height="100%"
                    fill="rgba(0,0,0,0.72)"
                    mask={`url(#spotlight-mask-${currentStep})`}
                  />
                  {/* Prismatic glow ring around target */}
                  <rect
                    x={`${targetEl.x - 2}%`}
                    y={`${targetEl.y - 2}%`}
                    width={`${targetEl.w + 4}%`}
                    height={`${(targetEl.h || 6) + 4}%`}
                    rx="8"
                    fill="none"
                    stroke="url(#prismatic-grad)"
                    strokeWidth="2.5"
                    filter="url(#glow-filter)"
                  />
                  <defs>
                    <linearGradient id="prismatic-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="hsl(270, 60%, 58%)" />
                      <stop offset="33%" stopColor="hsl(230, 70%, 65%)" />
                      <stop offset="66%" stopColor="hsl(300, 50%, 70%)" />
                      <stop offset="100%" stopColor="hsl(270, 60%, 58%)" />
                    </linearGradient>
                  </defs>
                </svg>
              )}

              {activePage?.elements.map((el) => (
                <MockElement
                  key={el.id}
                  el={el}
                  isHighlighted={phase === "running" && showCoach && el.id === activeStep?.targetId}
                />
              ))}

              {/* Analysis overlay (Sense → Analyze → Act + Watchdog) */}
              {phase === "running" && !showCoach && (
                <AnalysisOverlay analysisPhase={analysisPhase} />
              )}

              {/* Speculative pre-computation badge */}
              {phase === "running" && showCoach && currentStep === 0 && (
                <SpeculativeBadge />
              )}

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
                <CoachOverlay step={activeStep} stepIndex={currentStep} total={scenario.steps.length} />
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
                    <h3 className="text-lg font-bold text-foreground">{scenario.completionTitle}</h3>
                    <p className="text-sm text-muted-foreground text-center max-w-sm">{scenario.completionDesc}</p>
                    <div className="flex gap-3 mt-2 text-xs flex-wrap justify-center">
                      {scenario.completionStats.map((stat, i) => (
                        <div
                          key={i}
                          className={`px-3 py-1.5 rounded-md bg-${stat.color}/10 text-${stat.color} font-medium flex items-center gap-1.5`}
                        >
                          <span>{stat.icon}</span>
                          {stat.label}
                        </div>
                      ))}
                    </div>
                    <Button size="sm" variant="outline" onClick={reset} className="mt-3 gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Try Another Scenario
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
          {scenario.steps.map((_, i) => (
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
              {i < scenario.steps.length - 1 && (
                <div className="flex-1 h-0.5 rounded bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-primary"
                    initial={{ width: "0%" }}
                    animate={{
                      width: i < currentStep || phase === "done" ? "100%" : i === currentStep ? "50%" : "0%",
                    }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Back button */}
      {phase !== "done" && (
        <button onClick={reset} className="mt-3 mx-auto block text-[10px] text-muted-foreground hover:text-foreground transition-colors underline">
          ← Choose a different scenario
        </button>
      )}
    </div>
  );
}
