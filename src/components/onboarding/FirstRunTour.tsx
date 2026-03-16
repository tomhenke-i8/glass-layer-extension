/**
 * FirstRunTour — Lightweight tooltip walkthrough shown once on first login.
 * Shows 4 key areas: search/goal bar, agent page, help button, persona switcher.
 */
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, Search, Bot, HelpCircle, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

interface TourStep {
  title: string;
  description: string;
  icon: React.ElementType;
  position: "center" | "top-left" | "top-right" | "bottom";
  highlight?: string; // CSS selector hint (visual only)
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to Glass AI™! 👋",
    description: "This is your command center. Let's take a quick 30-second tour of the key areas.",
    icon: Layers,
    position: "center",
  },
  {
    title: "Start with a Goal",
    description: "Type what you want to accomplish in the search bar — \"audit my website\", \"plan a birthday party\", or \"draft a follow-up email\". Glass figures out the rest.",
    icon: Search,
    position: "top-left",
  },
  {
    title: "Your Agent Workspace",
    description: "The Agent page is where your AI runs tasks step-by-step. You approve each action before it happens — nothing runs without your say-so.",
    icon: Bot,
    position: "center",
  },
  {
    title: "Help is Always Here",
    description: "Hit the ? button anytime for page-specific guidance and quick navigation. You can also ask for help directly in the Chat — just describe what you need. Want a new feature? Submit ideas from Chat or the Roadmap page and we'll prioritize the most-requested ones.",
    icon: HelpCircle,
    position: "top-right",
  },
];

const STORAGE_KEY = "glass-first-run-tour-done";

export default function FirstRunTour() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user) return;
    const done = localStorage.getItem(STORAGE_KEY);
    if (!done) {
      // Small delay so the dashboard renders first
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(STORAGE_KEY, "true");
  };

  const next = () => {
    if (step >= TOUR_STEPS.length - 1) {
      dismiss();
    } else {
      setStep(s => s + 1);
    }
  };

  const skip = () => dismiss();

  if (!visible) return null;

  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;
  const isFirst = step === 0;

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-background/60 backdrop-blur-sm"
            onClick={skip}
          />

          {/* Tooltip card */}
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed z-[201] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-sm"
          >
            <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
              {/* Progress dots */}
              <div className="flex items-center justify-between px-5 pt-4">
                <div className="flex gap-1.5">
                  {TOUR_STEPS.map((_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === step ? "w-6 bg-primary" : i < step ? "w-1.5 bg-primary/40" : "w-1.5 bg-muted"
                      }`}
                    />
                  ))}
                </div>
                <button
                  onClick={skip}
                  className="text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label="Skip tour"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Content */}
              <div className="px-5 py-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                    <current.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{current.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {current.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="px-5 pb-4 flex items-center justify-between">
                {!isFirst ? (
                  <button
                    onClick={() => setStep(s => s - 1)}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Back
                  </button>
                ) : (
                  <button
                    onClick={skip}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Skip tour
                  </button>
                )}
                <Button size="sm" onClick={next} className="gap-1.5 text-xs">
                  {isLast ? "Get Started" : "Next"}
                  {!isLast && <ArrowRight className="h-3 w-3" />}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
