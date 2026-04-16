/**
 * useMemoryFeedback — thumbs-up / thumbs-down on shared_memory results.
 * Signals are stored in memory_feedback and automatically influence
 * future match_shared_memory similarity rankings.
 */
import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Signal = 1 | -1;

interface FeedbackState {
  [memoryId: string]: Signal;
}

export function useMemoryFeedback() {
  const [feedback, setFeedback] = useState<FeedbackState>({});
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const submitFeedback = useCallback(
    async (memoryId: string, signal: Signal, context?: string) => {
      setLoading(memoryId);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Not authenticated");

        // Upsert — one feedback per user per memory
        const { error } = await supabase.from("memory_feedback" as any).upsert(
          {
            user_id: user.id,
            memory_id: memoryId,
            signal,
            context: context || null,
          },
          { onConflict: "user_id,memory_id" }
        );

        if (error) throw error;

        setFeedback((prev) => ({ ...prev, [memoryId]: signal }));
        toast({
          title: signal === 1 ? "👍 Helpful" : "👎 Not helpful",
          description: "This will improve future results.",
        });
      } catch (err) {
        console.error("Feedback submit failed:", err);
        toast({
          title: "Feedback failed",
          description: "Could not save your feedback.",
          variant: "destructive",
        });
      } finally {
        setLoading(null);
      }
    },
    [toast]
  );

  const thumbsUp = useCallback(
    (memoryId: string, context?: string) => submitFeedback(memoryId, 1, context),
    [submitFeedback]
  );

  const thumbsDown = useCallback(
    (memoryId: string, context?: string) => submitFeedback(memoryId, -1, context),
    [submitFeedback]
  );

  return { feedback, loading, thumbsUp, thumbsDown };
}
