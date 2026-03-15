import { useState } from "react";
import { Compass, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

interface GuideMeButtonProps {
  /** The raw markdown content of the assistant message */
  content: string;
  /** Callback when guidance steps are ready — switches to guidance tab */
  onStartGuidance: (steps: GuidanceStep[]) => void;
}

export interface GuidanceStep {
  instruction: string;
  selector?: string;
  targetText?: string;
  confidence?: number;
  expectedOutcome?: string;
}

/**
 * Detects numbered step lists in AI chat messages and renders
 * a "🧭 Want me to guide you?" CTA that converts them into
 * a visual walkthrough.
 */
function extractStepsFromMarkdown(content: string): string[] {
  const lines = content.split("\n");
  const steps: string[] = [];

  for (const line of lines) {
    // Match patterns like "1. Do something", "**1.** Do something", "1) Do something", "- Step 1: ..."
    const match = line.match(
      /^\s*(?:\*{0,2})(\d+)[.)]\*{0,2}\s+(.+)/
    );
    if (match) {
      // Strip markdown bold/links but keep the text
      const clean = match[2]
        .replace(/\*\*/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
      if (clean.length > 5) {
        steps.push(clean);
      }
    }
  }

  return steps;
}

export default function GuideMeButton({ content, onStartGuidance }: GuideMeButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const detectedSteps = extractStepsFromMarkdown(content);

  // Only show if we detected 2+ numbered steps
  if (detectedSteps.length < 2) return null;

  const handleGuideMe = async () => {
    setIsLoading(true);
    try {
      // Try to enrich steps with selectors via plan-steps parse mode
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: {
          mode: "parse",
          customText: detectedSteps.map((s, i) => `${i + 1}. ${s}`).join("\n"),
          goal: detectedSteps[0],
        },
      });

      let guidanceSteps: GuidanceStep[];

      if (!error && data?.steps?.length) {
        guidanceSteps = data.steps.map((s: any) => ({
          instruction: s.instruction || s.description,
          selector: s.selector || s.targetSelector,
          targetText: s.targetText,
          confidence: s.confidence,
          expectedOutcome: s.expectedOutcome,
        }));
      } else {
        // Fallback: use raw detected steps
        guidanceSteps = detectedSteps.map((step) => ({
          instruction: step,
          confidence: 80,
        }));
      }

      setIsDone(true);
      onStartGuidance(guidanceSteps);
      toast.success("Visual navigation started!");
    } catch {
      // Fallback to raw steps
      const guidanceSteps: GuidanceStep[] = detectedSteps.map((step) => ({
        instruction: step,
        confidence: 80,
      }));
      setIsDone(true);
      onStartGuidance(guidanceSteps);
      toast.success("Navigation started with detected steps");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.button
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        onClick={handleGuideMe}
        disabled={isLoading || isDone}
        className="flex items-center gap-2 mt-3 w-full px-3 py-2.5 rounded-lg bg-gradient-to-r from-primary/15 to-accent/15 border border-primary/25 text-xs font-semibold text-primary hover:from-primary/25 hover:to-accent/25 hover:border-primary/40 transition-all disabled:opacity-60 disabled:cursor-not-allowed group"
      >
        {isDone ? (
          <CheckCircle2 className="w-4 h-4 text-primary" />
        ) : isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Compass className="w-4 h-4 group-hover:rotate-45 transition-transform duration-300" />
        )}
        <span>
          {isDone
            ? "Guidance started!"
            : isLoading
              ? "Preparing navigation…"
              : "🧭 Want me to guide you through this?"}
        </span>
        {!isDone && !isLoading && (
          <span className="ml-auto text-[10px] opacity-70 bg-primary/10 px-1.5 py-0.5 rounded-full">
            {detectedSteps.length} steps
          </span>
        )}
      </motion.button>
    </AnimatePresence>
  );
}
