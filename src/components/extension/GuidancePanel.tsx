import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, SkipForward, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";

interface Step {
  stepNumber: number;
  instruction: string;
  targetSelector: string;
  actionType: string;
  expectedOutcome: string;
  confidence: number;
}

interface GuidancePanelProps {
  plan: {
    goal: string;
    steps: Step[];
    notes?: string;
  };
  currentStepIndex: number;
  status: string;
  onSkip: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
}

const GuidancePanel = ({
  plan,
  currentStepIndex,
  status,
  onSkip,
  onStop,
  onPause,
  onResume,
}: GuidancePanelProps) => {
  const [scribeMuted, setScribeMuted] = useState(false);

  return (
    <div className="space-y-3">
      {/* Auto-Scribe disclosure notice */}
      {!scribeMuted && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/15 text-[11px] text-muted-foreground"
        >
          <Eye className="w-3.5 h-3.5 text-primary flex-shrink-0" />
          <span className="flex-1">Glass is observing this session to improve guidance</span>
          <button
            onClick={() => setScribeMuted(true)}
            className="flex-shrink-0 p-1 rounded hover:bg-primary/10 transition-colors"
            title="Mute observation for this session"
          >
            <EyeOff className="w-3 h-3 text-muted-foreground" />
          </button>
        </motion.div>
      )}

      {/* Goal header */}
      <div className="p-3 rounded-lg bg-card border border-border">
        <div className="text-xs text-primary font-medium mb-1">Current Goal</div>
        <div className="text-sm text-foreground font-medium">{plan.goal}</div>
      </div>

      {/* Steps */}
      <div className="space-y-1">
        {plan.steps.map((step, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`flex items-start gap-2 p-2 rounded-lg transition-colors ${
              i === currentStepIndex
                ? "bg-primary/10 border border-primary/30"
                : i < currentStepIndex
                  ? "opacity-50"
                  : "opacity-70"
            }`}
          >
            <div className="mt-0.5 flex-shrink-0">
              {i < currentStepIndex ? (
                <CheckCircle2 className="w-4 h-4 text-primary" />
              ) : i === currentStepIndex ? (
                status === "waiting_for_user" ? (
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                ) : (
                  <Circle className="w-4 h-4 text-primary" />
                )
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs text-foreground leading-relaxed">{step.instruction}</div>
              {i === currentStepIndex && step.confidence < 70 && (
                <div className="flex items-center gap-1 mt-1 text-[10px] text-destructive">
                  <AlertCircle className="w-3 h-3" />
                  Low confidence ({step.confidence}%)
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-2 pt-2">
        {status === "guiding" || status === "waiting_for_user" ? (
          <>
            <button
              onClick={onPause}
              className="flex-1 py-2 rounded-lg text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
            >
              Pause
            </button>
            <button
              onClick={onSkip}
              className="flex-1 py-2 rounded-lg text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition-colors flex items-center justify-center gap-1"
            >
              <SkipForward className="w-3 h-3" /> Skip
            </button>
          </>
        ) : status === "idle" ? (
          <button
            onClick={onResume}
            className="flex-1 py-2 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:scale-[1.02] transition-transform"
          >
            Resume
          </button>
        ) : null}
        <button
          onClick={onStop}
          className="px-4 py-2 rounded-lg text-xs font-medium bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
        >
          Stop
        </button>
      </div>

      {plan.notes && (
        <div className="p-2 rounded-lg bg-card border border-border text-[10px] text-muted-foreground">
          💡 {plan.notes}
        </div>
      )}
    </div>
  );
};

export default GuidancePanel;
