import { useState } from "react";
import {
  CheckCircle2,
  Play,
  ClipboardPaste,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Edit3,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface PreviewStep {
  instruction: string;
  selector?: string;
  targetText?: string;
  confidence?: number;
  expectedOutcome?: string;
}

interface PlanPreviewProps {
  /** The original user goal */
  goal: string;
  /** AI-generated steps to preview */
  steps: PreviewStep[];
  /** AI summary message */
  message?: string;
  /** Whether the AI thinks this is achievable */
  feasible?: boolean;
  /** Loading state while parsing custom steps */
  isParsing?: boolean;
  /** Called when user confirms and wants to start the walkthrough */
  onConfirm: (steps: PreviewStep[]) => void;
  /** Called when user wants to cancel / go back */
  onCancel: () => void;
  /** Called when user pastes custom steps text */
  onPasteCustomSteps: (text: string) => void;
}

export default function PlanPreview({
  goal,
  steps,
  message,
  feasible = true,
  isParsing = false,
  onConfirm,
  onCancel,
  onPasteCustomSteps,
}: PlanPreviewProps) {
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customText, setCustomText] = useState("");
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const handlePasteSubmit = () => {
    if (!customText.trim()) return;
    onPasteCustomSteps(customText.trim());
    setCustomText("");
    setShowCustomInput(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground">
            Here's my plan
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            For: "{goal}"
          </p>
        </div>
      </div>

      {/* AI message */}
      {message && (
        <p className="text-sm text-muted-foreground bg-secondary/40 rounded-lg px-3 py-2 border border-border/30">
          {message}
        </p>
      )}

      {/* Feasibility warning */}
      {!feasible && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/20">
          <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
          <p className="text-xs text-destructive">
            I'm not fully confident I can guide you through this. Review the steps below or paste your own instructions.
          </p>
        </div>
      )}

      {/* Steps list */}
      <div className="space-y-1.5">
        {steps.map((step, i) => (
          <div
            key={i}
            className="group rounded-lg border border-border/40 bg-card hover:border-border/80 transition-colors"
          >
            <button
              onClick={() => setExpandedStep(expandedStep === i ? null : i)}
              className="w-full flex items-center gap-3 p-3 text-left"
            >
              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                {i + 1}
              </span>
              <span className="text-sm text-foreground flex-1 min-w-0">
                {step.instruction}
              </span>
              {step.confidence != null && (
                <span
                  className={cn(
                    "text-[10px] font-medium px-1.5 py-0.5 rounded-full flex-shrink-0",
                    step.confidence >= 90
                      ? "bg-primary/10 text-primary"
                      : step.confidence >= 70
                      ? "bg-accent/20 text-accent-foreground"
                      : "bg-destructive/10 text-destructive"
                  )}
                >
                  {step.confidence}%
                </span>
              )}
              {step.expectedOutcome && (
                expandedStep === i ? (
                  <ChevronUp className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                )
              )}
            </button>
            {expandedStep === i && step.expectedOutcome && (
              <div className="px-3 pb-3 pl-11">
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium">Expected: </span>
                  {step.expectedOutcome}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 pt-1">
        <button
          onClick={() => onConfirm(steps)}
          disabled={steps.length === 0}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="w-4 h-4" />
          Start Walkthrough
        </button>
        <button
          onClick={() => setShowCustomInput(!showCustomInput)}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-secondary/60 border border-border/50 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="Paste your own steps"
        >
          {showCustomInput ? (
            <Edit3 className="w-3.5 h-3.5" />
          ) : (
            <ClipboardPaste className="w-3.5 h-3.5" />
          )}
          {showCustomInput ? "Hide" : "Paste Steps"}
        </button>
        <button
          onClick={onCancel}
          className="px-3 py-2.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          Cancel
        </button>
      </div>

      {/* Custom steps input */}
      {showCustomInput && (
        <div className="rounded-lg border border-border bg-secondary/20 p-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            Paste instructions, a how-to guide, or numbered steps. Glass will convert them into a guided walkthrough.
          </p>
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder={`e.g.\n1. Go to Settings\n2. Click "Security"\n3. Select "Change Password"\n4. Enter your new password`}
            className="w-full h-32 px-3 py-2 rounded-lg bg-background border border-border/50 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            disabled={isParsing}
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => {
                setShowCustomInput(false);
                setCustomText("");
              }}
              className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handlePasteSubmit}
              disabled={!customText.trim() || isParsing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isParsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Convert to Walkthrough
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
