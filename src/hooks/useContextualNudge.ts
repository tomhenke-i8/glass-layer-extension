import { useState, useCallback, useMemo } from "react";
import { getNudgesForSurface, type NudgeDefinition, type NudgeTrigger } from "@/lib/nudge-registry";
import { usePersona } from "@/hooks/usePersona";

const STORAGE_KEY = "glass-nudge-state";

interface NudgeState {
  /** nudge_id → { dismissed_at, impression_count } */
  [nudgeId: string]: {
    dismissedAt: number | null;
    impressions: number;
  };
}

function loadState(): NudgeState {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveState(state: NudgeState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function isNudgeVisible(nudge: NudgeDefinition, state: NudgeState): boolean {
  const s = state[nudge.id];
  if (!s) return true;

  // Max impressions exceeded
  if (s.impressions >= nudge.maxImpressions) return false;

  // Dismissed recently
  if (s.dismissedAt) {
    const daysSinceDismiss = (Date.now() - s.dismissedAt) / (1000 * 60 * 60 * 24);
    if (daysSinceDismiss < nudge.dismissDays) return false;
  }

  return true;
}

/**
 * Central hook for the Contextual Nudge Engine.
 * 
 * Usage:
 *   const { activeNudge, dismiss, recordImpression } = useContextualNudge("contacts", "empty_state");
 * 
 * Returns at most ONE nudge (highest priority that passes all rules).
 */
export function useContextualNudge(surface: string, trigger?: NudgeTrigger) {
  const { persona } = usePersona();
  const [state, setState] = useState<NudgeState>(loadState);

  const activeNudge = useMemo(() => {
    const candidates = getNudgesForSurface(surface, persona);
    const filtered = candidates.filter(n => {
      if (trigger && n.trigger !== trigger) return false;
      return isNudgeVisible(n, state);
    });
    return filtered[0] || null; // highest priority first (already sorted)
  }, [surface, trigger, persona, state]);

  const dismiss = useCallback((nudgeId: string) => {
    setState(prev => {
      const next = {
        ...prev,
        [nudgeId]: {
          dismissedAt: Date.now(),
          impressions: (prev[nudgeId]?.impressions || 0),
        },
      };
      saveState(next);
      return next;
    });
  }, []);

  const recordImpression = useCallback((nudgeId: string) => {
    setState(prev => {
      const existing = prev[nudgeId] || { dismissedAt: null, impressions: 0 };
      const next = {
        ...prev,
        [nudgeId]: {
          ...existing,
          impressions: existing.impressions + 1,
        },
      };
      saveState(next);
      return next;
    });
  }, []);

  const resetNudge = useCallback((nudgeId: string) => {
    setState(prev => {
      const next = { ...prev };
      delete next[nudgeId];
      saveState(next);
      return next;
    });
  }, []);

  return { activeNudge, dismiss, recordImpression, resetNudge };
}
