import { useEffect, useRef } from "react";
import { useUserTier, type UserTier } from "./useUserTier";
import { toast } from "sonner";
import confetti from "canvas-confetti";

/**
 * Detects when a user crosses from "new" → "intermediate" tier
 * and shows a professional, subdued celebration (brief confetti + toast).
 */
export function useTierCelebration() {
  const { tier, sessionCount, isManualOverride } = useUserTier();
  const prevTierRef = useRef<UserTier | null>(null);
  const hasCheckedRef = useRef(false);

  useEffect(() => {
    // Skip if manual override — user chose their tier
    if (isManualOverride) return;

    // On first render, just record the current tier
    if (!hasCheckedRef.current) {
      hasCheckedRef.current = true;
      // Check localStorage for the last known tier
      const stored = localStorage.getItem("glassai_last_tier");
      if (stored && stored === "new" && tier === "intermediate") {
        // User just crossed the threshold since last visit
        celebrate();
      }
      localStorage.setItem("glassai_last_tier", tier);
      prevTierRef.current = tier;
      return;
    }

    // Detect live transition
    if (prevTierRef.current === "new" && tier === "intermediate") {
      celebrate();
    }

    prevTierRef.current = tier;
    localStorage.setItem("glassai_last_tier", tier);
  }, [tier, isManualOverride]);
}

function celebrate() {
  // Subdued, professional confetti — small burst, muted colors, quick fade
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { y: 0.7 },
    colors: ["#2dd4bf", "#38bdf8", "#818cf8", "#a78bfa"],
    gravity: 1.2,
    scalar: 0.8,
    ticks: 120,
    disableForReducedMotion: true,
  });

  // Professional toast
  toast.success("New features unlocked!", {
    description:
      "You've completed enough tasks to unlock Sessions, Reports, and more. Explore them in the navigation.",
    duration: 6000,
  });
}
