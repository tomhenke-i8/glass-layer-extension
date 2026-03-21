import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, Bot, Zap, Link, Eye, Mail, DollarSign, Share2, Globe, Heart, Users, Gift, Plane, Sparkles, Rocket, Layers, Calendar, Search, Upload, Clock, Flame, Store, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useContextualNudge } from "@/hooks/useContextualNudge";
import type { NudgeTrigger } from "@/lib/nudge-registry";

const ICON_MAP: Record<string, React.ElementType> = {
  Bot, Zap, Link, Eye, Mail, DollarSign, Share2, Globe, Heart, Users, Gift,
  Plane, Sparkles, Rocket, Layers, Calendar, Search, Upload, Clock, Flame,
  Store, Send, ArrowRight,
  // Fallbacks for names not in lucide
  Brain: Sparkles, Magnet: Zap, Trophy: Sparkles, Stethoscope: Heart, Workflow: Layers,
};

interface ContextualNudgeProps {
  surface: string;
  trigger?: NudgeTrigger;
  /** Override trigger condition — nudge only shows when true */
  condition?: boolean;
  className?: string;
  /** Callback when CTA clicked (in addition to navigation) */
  onAction?: (nudgeId: string) => void;
}

export default function ContextualNudge({
  surface,
  trigger,
  condition = true,
  className = "",
  onAction,
}: ContextualNudgeProps) {
  const navigate = useNavigate();
  const { activeNudge, dismiss, recordImpression } = useContextualNudge(surface, trigger);
  const impressionRecorded = useRef<string | null>(null);

  // Record impression once per nudge
  useEffect(() => {
    if (activeNudge && condition && impressionRecorded.current !== activeNudge.id) {
      recordImpression(activeNudge.id);
      impressionRecorded.current = activeNudge.id;
    }
  }, [activeNudge, condition, recordImpression]);

  if (!activeNudge || !condition) return null;

  const IconComp = ICON_MAP[activeNudge.icon || "Sparkles"] || Sparkles;

  const categoryColors: Record<string, string> = {
    discovery: "border-primary/20 bg-primary/5",
    escalation: "border-amber-500/20 bg-amber-500/5",
    viral: "border-emerald-500/20 bg-emerald-500/5",
    retention: "border-blue-500/20 bg-blue-500/5",
    monetize: "border-purple-500/20 bg-purple-500/5",
    chain: "border-orange-500/20 bg-orange-500/5",
    agent: "border-cyan-500/20 bg-cyan-500/5",
    personal: "border-pink-500/20 bg-pink-500/5",
  };

  const categoryIconColors: Record<string, string> = {
    discovery: "text-primary",
    escalation: "text-amber-500",
    viral: "text-emerald-500",
    retention: "text-blue-500",
    monetize: "text-purple-500",
    chain: "text-orange-500",
    agent: "text-cyan-500",
    personal: "text-pink-500",
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.3 }}
        className={`relative border rounded-lg p-3 ${categoryColors[activeNudge.category] || "border-border bg-muted/30"} ${className}`}
      >
        <button
          onClick={() => dismiss(activeNudge.id)}
          className="absolute top-2 right-2 p-0.5 rounded-full hover:bg-muted/50 transition-colors"
          aria-label="Dismiss"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>

        <div className="flex items-start gap-3 pr-6">
          <div className={`mt-0.5 ${categoryIconColors[activeNudge.category] || "text-primary"}`}>
            <IconComp className="h-4.5 w-4.5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium leading-snug">{activeNudge.message}</p>
            {activeNudge.detail && (
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{activeNudge.detail}</p>
            )}
            {activeNudge.actionLabel && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-1.5 h-7 px-2 text-xs gap-1"
                onClick={() => {
                  onAction?.(activeNudge.id);
                  if (activeNudge.actionRoute) {
                    navigate(activeNudge.actionRoute);
                  }
                  dismiss(activeNudge.id);
                }}
              >
                {activeNudge.actionLabel}
                <ArrowRight className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
