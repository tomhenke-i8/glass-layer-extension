import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lightbulb, EyeOff, Send, DollarSign, ChevronRight, ChevronLeft, X, Sparkles, ArrowRight, Rocket
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent,
} from "@/components/ui/dialog";

const STORAGE_KEY = "glass-flywheel-seen";

const steps = [
  {
    icon: Lightbulb,
    accent: "from-amber-500 to-orange-500",
    accentText: "text-amber-400",
    badge: "STEP 1",
    title: "Start with What You Know",
    subtitle: "Your expertise is the product.",
    body: "You already have knowledge others will pay for. Whether it's fitness coaching, marketing strategy, or real estate analysis — Glass AI turns your expertise into a professional, sellable report in under 60 seconds.",
    visual: "💡 → 📊",
  },
  {
    icon: EyeOff,
    accent: "from-violet-500 to-purple-500",
    accentText: "text-violet-400",
    badge: "STEP 2",
    title: "Mask & Preview",
    subtitle: "Show the value, gate the details.",
    body: "Glass AI generates a full analysis, then automatically creates a \"masked\" preview — your prospect sees headlines, scores, and charts, but the actionable insights are blurred. It's the ultimate teaser that proves you can help.",
    visual: "📊 → 🔒",
  },
  {
    icon: Send,
    accent: "from-blue-500 to-cyan-500",
    accentText: "text-blue-400",
    badge: "STEP 3",
    title: "Send & Convert",
    subtitle: "\"I found some issues. Want the full report?\"",
    body: "Share the masked preview link with your prospect. They see exactly what you found — enough to know they need your help, not enough to DIY it. One click to buy the full report or book a call with you.",
    visual: "🔒 → 🤝",
  },
  {
    icon: DollarSign,
    accent: "from-emerald-500 to-green-500",
    accentText: "text-emerald-400",
    badge: "STEP 4",
    title: "Get Paid Automatically",
    subtitle: "Revenue on autopilot.",
    body: "When they buy, Stripe handles payment and you get 75% deposited directly. The full report unlocks instantly — no manual delivery. Rinse and repeat. Scale to hundreds of prospects with batch generation.",
    visual: "🤝 → 💰",
  },
  {
    icon: Rocket,
    accent: "from-pink-500 to-rose-500",
    accentText: "text-pink-400",
    badge: "THE BIG PICTURE",
    title: "Your Business Partner in a Box",
    subtitle: "Idea → Bank deposit. That's it.",
    body: "Go beyond reports. Build one-touch client websites, launch automated daily competitor intel monitors, create one-click omnichannel campaigns (email, LinkedIn, social media) — all for your clients, all revenue-generating. We handle the entire stack: AI generation, hosting, payments, fulfillment, delivery, and client management. You create the product and set the price. We run all operations on a 75/25 revshare — we only win when you do. No capital. No configuration. No stress.",
    visual: "💰 → 🚀",
  },
];

interface Props {
  forceOpen?: boolean;
  onClose?: () => void;
}

export default function RevenueFlywheelExplainer({ forceOpen, onClose }: Props) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      setOpen(true);
      setStep(0);
      return;
    }
  }, [forceOpen]);

  useEffect(() => {
    if (forceOpen !== undefined) return;
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) {
      setOpen(true);
    }
  }, []);

  const handleClose = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setOpen(false);
    onClose?.();
  };

  const handleNext = () => {
    if (step < steps.length - 1) setStep(step + 1);
    else handleClose();
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const current = steps[step];
  const Icon = current.icon;
  const isLast = step === steps.length - 1;

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden border-primary/20 bg-card">
        {/* Progress bar */}
        <div className="flex gap-1 px-6 pt-5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                i <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
            className="px-6 pt-5 pb-6"
          >
            {/* Badge + Icon */}
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${current.accent} flex items-center justify-center shadow-lg`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${current.accentText}`}>
                  {current.badge}
                </span>
                <h3 className="text-lg font-bold text-foreground leading-tight">{current.title}</h3>
              </div>
            </div>

            {/* Subtitle */}
            <p className="text-sm font-semibold text-foreground/80 mb-2 italic">
              "{current.subtitle}"
            </p>

            {/* Body */}
            <p className="text-sm text-muted-foreground leading-relaxed mb-5">
              {current.body}
            </p>

            {/* Visual flow indicator */}
            <div className="flex items-center justify-center gap-3 py-3 rounded-xl bg-muted/50 border border-border/50 mb-5">
              {steps.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`text-2xl transition-all duration-300 ${i === step ? "scale-125 drop-shadow-lg" : "opacity-40 scale-90"}`}>
                    {i === 0 ? "💡" : i === 1 ? "🔒" : i === 2 ? "🤝" : i === 3 ? "💰" : "🚀"}
                  </span>
                  {i < steps.length - 1 && (
                    <ArrowRight className={`w-3.5 h-3.5 ${i < step ? "text-primary" : "text-muted-foreground/30"}`} />
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between px-6 pb-5">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <Button variant="ghost" size="sm" onClick={handleBack} className="gap-1 text-muted-foreground">
                <ChevronLeft className="w-4 h-4" /> Back
              </Button>
            ) : (
              <Button variant="ghost" size="sm" onClick={handleClose} className="text-muted-foreground">
                Skip
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground mr-1">
              {step + 1} / {steps.length}
            </span>
            <Button
              onClick={handleNext}
              size="sm"
              className={`gap-1.5 ${isLast ? "bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-lg" : ""}`}
            >
              {isLast ? (
                <>
                  <Rocket className="w-4 h-4" /> Let's Build
                </>
              ) : (
                <>
                  Next <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
