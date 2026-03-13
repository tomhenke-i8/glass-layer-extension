/**
 * Banner that appears when a task has earned enough trust for a consent tier upgrade.
 */
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ArrowUp, X, Sparkles, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TrustPromotion, ConsentTier } from "@/hooks/useEarnedTrust";

const TIER_LABELS: Record<ConsentTier, { label: string; icon: React.ElementType; color: string }> = {
  confirm: { label: "Full Approval", icon: Shield, color: "text-muted-foreground" },
  notify: { label: "Notify Mode", icon: Sparkles, color: "text-primary" },
  auto: { label: "Automatic", icon: ArrowUp, color: "text-accent" },
  scheduled: { label: "Scheduled", icon: Calendar, color: "text-accent" },
};

interface TrustPromotionBannerProps {
  promotion: TrustPromotion | null;
  onAccept: (taskType: string, newTier: ConsentTier) => void;
  onDismiss: () => void;
}

export function TrustPromotionBanner({ promotion, onAccept, onDismiss }: TrustPromotionBannerProps) {
  if (!promotion) return null;

  const suggested = TIER_LABELS[promotion.suggestedTier];
  const SuggestedIcon = suggested.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10, height: 0 }}
        animate={{ opacity: 1, y: 0, height: "auto" }}
        exit={{ opacity: 0, y: -10, height: 0 }}
        className="rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 p-4 mb-4"
      >
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-primary/10 p-2 shrink-0">
            <SuggestedIcon className={`w-5 h-5 ${suggested.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground mb-1">
              🎉 Trust Earned: Upgrade to {suggested.label}?
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
              {promotion.message}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="text-xs h-7"
                onClick={() => onAccept(promotion.taskType, promotion.suggestedTier)}
              >
                <ArrowUp className="w-3 h-3 mr-1" />
                Yes, upgrade to {suggested.label}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7 text-muted-foreground"
                onClick={onDismiss}
              >
                Not yet
              </Button>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0" onClick={onDismiss}>
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Trust progress indicator */}
        <div className="mt-3 flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>{promotion.successfulRuns} successful runs</span>
          <span>·</span>
          <span className="flex items-center gap-1">
            {["confirm", "notify", "auto", "scheduled"].map((tier, i) => (
              <div
                key={tier}
                className={`w-2 h-2 rounded-full ${
                  tier === promotion.suggestedTier
                    ? "bg-primary animate-pulse"
                    : tier === promotion.currentTier
                    ? "bg-primary"
                    : i < ["confirm", "notify", "auto", "scheduled"].indexOf(promotion.currentTier)
                    ? "bg-primary/50"
                    : "bg-muted-foreground/20"
                }`}
              />
            ))}
          </span>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
