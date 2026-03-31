import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

interface StreakData {
  current_streak: number;
  longest_streak: number;
  last_active_date: string;
  total_active_days: number;
}

export function useEngagementStreak() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: streak, isLoading } = useQuery({
    queryKey: ["engagement-streak", user?.id],
    queryFn: async (): Promise<StreakData | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("engagement_streaks")
        .select("current_streak, longest_streak, last_active_date, total_active_days")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const recordActivity = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const today = new Date().toISOString().split("T")[0];

      // If already active today, skip
      if (streak?.last_active_date === today) return;

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];

      const isConsecutive = streak?.last_active_date === yesterdayStr;
      const newStreak = isConsecutive ? (streak?.current_streak || 0) + 1 : 1;
      const newLongest = Math.max(newStreak, streak?.longest_streak || 0);
      const newTotal = (streak?.total_active_days || 0) + 1;

      const { error } = await supabase
        .from("engagement_streaks")
        .upsert({
          user_id: user.id,
          current_streak: newStreak,
          longest_streak: newLongest,
          last_active_date: today,
          streak_started_at: isConsecutive ? (streak as any)?.streak_started_at || today : today,
          total_active_days: newTotal,
        }, { onConflict: "user_id" });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["engagement-streak"] });
    },
  });

  // Auto-record on mount (user opened the app today)
  useEffect(() => {
    if (user && !isLoading) {
      const today = new Date().toISOString().split("T")[0];
      if (streak?.last_active_date !== today) {
        recordActivity.mutate();
      }
    }
  }, [user, isLoading, streak?.last_active_date]);

  return {
    currentStreak: streak?.current_streak || 0,
    longestStreak: streak?.longest_streak || 0,
    totalActiveDays: streak?.total_active_days || 0,
    isLoading,
  };
}
