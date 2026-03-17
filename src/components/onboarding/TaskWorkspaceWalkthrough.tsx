/**
 * First-time walkthrough for the Task Workspace.
 * Shows 3 slides explaining the chat+steps flow, then dismisses permanently.
 */
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageCircle, ListChecks, Play, Pencil, ChevronRight,
  ChevronLeft, X, Link2, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "glass-task-workspace-walkthrough-seen";

interface Slide {
  icon: React.ElementType;
  accentIcon?: React.ElementType;
  title: string;
  description: string;
  visual: React.ReactNode;
}

function MockChatBubble({ role, text }: { role: "user" | "ai"; text: string }) {
  return (
    <div className={`flex ${role === "user" ? "justify-end" : "justify-start"}`}>
      <div
        className={`rounded-xl px-3 py-2 text-xs max-w-[80%] ${
          role === "user"
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        }`}
      >
        {text}
      </div>
    </div>
  );
}

function MockStepList() {
  const steps = [
    { label: "Collect business name and goals", done: false },
    { label: "Generate website layout and copy", done: false },
    { label: "Configure domain and hosting", done: false },
    { label: "Set up lead capture forms", done: false },
  ];
  return (
    <div className="space-y-2">
      {steps.map((s, i) => (
        <div
          key={i}
          className="flex items-center gap-2 rounded-lg border border-border bg-card/80 px-3 py-2 text-xs text-foreground"
        >
          <span className="w-5 h-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold">
            {i + 1}
          </span>
          <span className="flex-1">{s.label}</span>
          <Pencil className="w-3 h-3 text-muted-foreground" />
        </div>
      ))}
    </div>
  );
}

const SLIDES: Slide[] = [
  {
    icon: MessageCircle,
    title: "Tell Glass what you need",
    description:
      "Just describe what you're trying to achieve — like talking to a smart assistant. Glass will figure out the structure.",
    visual: (
      <div className="bg-card/60 rounded-xl border border-border p-4 space-y-3">
        <MockChatBubble
          role="user"
          text="Launch a professional website for my bakery with online ordering"
        />
        <MockChatBubble
          role="ai"
          text="Great — I've built a 5-step plan. You can edit any step before we run it."
        />
      </div>
    ),
  },
  {
    icon: ListChecks,
    title: "Review and edit the steps",
    description:
      "Glass creates an action plan on the right. Click any step to edit it, reorder them, add new ones, or remove what you don't need.",
    visual: (
      <div className="bg-card/60 rounded-xl border border-border p-4">
        <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 font-semibold">
          Action Plan
        </div>
        <MockStepList />
      </div>
    ),
  },
  {
    icon: Play,
    accentIcon: Link2,
    title: "Run it — then chain more tasks",
    description:
      "Hit Run Task when ready. When it finishes, Glass suggests a follow-up task you can chain — like sending invites after creating an event. Save chains to reuse or share.",
    visual: (
      <div className="space-y-3">
        <div className="bg-card/60 rounded-xl border border-border p-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-primary-foreground text-xs font-semibold">
            <Play className="w-3.5 h-3.5" /> Run Task
          </div>
        </div>
        <div className="bg-card/60 rounded-xl border border-dashed border-primary/30 p-3 flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2">
            <Link2 className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xs">
            <span className="font-semibold text-foreground">Chain a follow-up?</span>
            <p className="text-muted-foreground">Send invites to your guest list →</p>
          </div>
        </div>
      </div>
    ),
  },
];

export default function TaskWorkspaceWalkthrough({ onDismiss }: { onDismiss: () => void }) {
  const [current, setCurrent] = useState(0);
  const slide = SLIDES[current];
  const isLast = current === SLIDES.length - 1;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
        >
          {/* Close */}
          <button
            onClick={onDismiss}
            className="absolute top-3 right-3 z-10 h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-1.5 pt-5">
            {SLIDES.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === current ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>

          {/* Content */}
          <div className="p-6 pt-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={current}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <slide.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">{slide.title}</h2>
                </div>
                <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                  {slide.description}
                </p>
                <div className="mb-2">{slide.visual}</div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between border-t border-border px-6 py-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrent(Math.max(0, current - 1))}
              disabled={current === 0}
              className="gap-1 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </Button>
            <span className="text-xs text-muted-foreground">
              {current + 1} of {SLIDES.length}
            </span>
            {isLast ? (
              <Button size="sm" onClick={onDismiss} className="gap-1 text-xs">
                <Sparkles className="w-3.5 h-3.5" /> Got it, let's go
              </Button>
            ) : (
              <Button size="sm" onClick={() => setCurrent(current + 1)} className="gap-1 text-xs">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function useTaskWorkspaceWalkthrough() {
  const [showWalkthrough, setShowWalkthrough] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) {
      setShowWalkthrough(true);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setShowWalkthrough(false);
  };

  return { showWalkthrough, dismiss };
}
