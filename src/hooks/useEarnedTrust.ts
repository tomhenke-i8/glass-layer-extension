/**
 * Earned-Trust Consent Engine
 * 
 * Tracks successful runs per task type and auto-suggests consent tier upgrades:
 * - First 3 runs: Full consent mode (confirm)
 * - After 3 successful runs: Offer "notify" mode
 * - After 10 successful auto-runs: Offer scheduled automation
 */
import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type ConsentTier = "confirm" | "notify" | "auto" | "scheduled";

export interface TrustScore {
  id: string;
  user_id: string;
  task_type: string;
  successful_runs: number;
  total_runs: number;
  consent_tier: ConsentTier;
  last_run_at: string | null;
  auto_promoted_at: string | null;
}

export interface TrustPromotion {
  taskType: string;
  currentTier: ConsentTier;
  suggestedTier: ConsentTier;
  successfulRuns: number;
  message: string;
}

const THRESHOLDS = {
  notify: 3,    // After 3 successful confirm runs → offer notify
  auto: 7,      // After 7 successful notify runs → offer auto
  scheduled: 10, // After 10 successful auto runs → offer scheduled
};

function getSuggestedTier(score: TrustScore): TrustPromotion | null {
  const { successful_runs, consent_tier, task_type } = score;

  if (consent_tier === "confirm" && successful_runs >= THRESHOLDS.notify) {
    return {
      taskType: task_type,
      currentTier: "confirm",
      suggestedTier: "notify",
      successfulRuns: successful_runs,
      message: `You've successfully run "${task_type}" ${successful_runs} times. Want me to just handle this next time and send you a summary?`,
    };
  }

  if (consent_tier === "notify" && successful_runs >= THRESHOLDS.auto) {
    return {
      taskType: task_type,
      currentTier: "notify",
      suggestedTier: "auto",
      successfulRuns: successful_runs,
      message: `"${task_type}" has run perfectly ${successful_runs} times. Ready to let it run fully automatically?`,
    };
  }

  if (consent_tier === "auto" && successful_runs >= THRESHOLDS.scheduled) {
    return {
      taskType: task_type,
      currentTier: "auto",
      suggestedTier: "scheduled",
      successfulRuns: successful_runs,
      message: `"${task_type}" is running like clockwork (${successful_runs} successful runs). Want to schedule it to run automatically on a recurring basis?`,
    };
  }

  return null;
}

export function useEarnedTrust() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [pendingPromotion, setPendingPromotion] = useState<TrustPromotion | null>(null);

  // Fetch all trust scores
  const { data: trustScores = [] } = useQuery({
    queryKey: ["task_trust_scores", user?.id],
    queryFn: async (): Promise<TrustScore[]> => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("task_trust_scores" as any)
        .select("*")
        .eq("user_id", user.id);
      if (error) throw error;
      return (data || []) as any;
    },
    enabled: !!user,
  });

  // Record a completed run
  const recordRun = useMutation({
    mutationFn: async ({ taskType, success }: { taskType: string; success: boolean }) => {
      if (!user) throw new Error("Not authenticated");

      const existing = trustScores.find(s => s.task_type === taskType);

      if (existing) {
        const updates: any = {
          total_runs: existing.total_runs + 1,
          last_run_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        if (success) {
          updates.successful_runs = existing.successful_runs + 1;
        }
        const { error } = await supabase
          .from("task_trust_scores" as any)
          .update(updates)
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("task_trust_scores" as any)
          .insert({
            user_id: user.id,
            task_type: taskType,
            successful_runs: success ? 1 : 0,
            total_runs: 1,
            consent_tier: "confirm",
            last_run_at: new Date().toISOString(),
          } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["task_trust_scores", user?.id] });
    },
  });

  // Accept a tier promotion
  const acceptPromotion = useMutation({
    mutationFn: async ({ taskType, newTier }: { taskType: string; newTier: ConsentTier }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("task_trust_scores" as any)
        .update({
          consent_tier: newTier,
          auto_promoted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as any)
        .eq("user_id", user.id)
        .eq("task_type", taskType);
      if (error) throw error;
    },
    onSuccess: () => {
      setPendingPromotion(null);
      queryClient.invalidateQueries({ queryKey: ["task_trust_scores", user?.id] });
    },
  });

  // Check for promotions whenever trust scores change
  useEffect(() => {
    for (const score of trustScores) {
      const promotion = getSuggestedTier(score);
      if (promotion) {
        setPendingPromotion(promotion);
        break;
      }
    }
  }, [trustScores]);

  // Get consent tier for a task type
  const getConsentTier = useCallback((taskType: string): ConsentTier => {
    const score = trustScores.find(s => s.task_type === taskType);
    return (score?.consent_tier as ConsentTier) || "confirm";
  }, [trustScores]);

  return {
    trustScores,
    pendingPromotion,
    recordRun: recordRun.mutateAsync,
    acceptPromotion: acceptPromotion.mutateAsync,
    dismissPromotion: () => setPendingPromotion(null),
    getConsentTier,
  };
}
