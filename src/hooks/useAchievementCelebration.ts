import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import confetti from "canvas-confetti";
import { toast } from "sonner";

const STORAGE_KEY = "glass-earned-badges";

function getEarnedBadges(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveEarnedBadges(badges: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(badges));
}

export function useAchievementCelebration() {
  const { user } = useAuth();
  const hasChecked = useRef(false);

  const { data: stats } = useQuery({
    queryKey: ["achievement-check", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data: sessions } = await supabase
        .from("coaching_sessions")
        .select("id, result, duration_seconds, url, created_at")
        .eq("user_id", user.id);

      const all = sessions || [];
      const completed = all.filter((s) => s.result === "completed").length;
      const fast = all.filter((s) => s.result === "completed" && (s.duration_seconds || 999) < 60).length;
      const domains = new Set<string>();
      all.forEach((s) => { try { domains.add(new URL(s.url).hostname); } catch {} });

      return { total: all.length, completed, fast, domains: domains.size };
    },
    enabled: !!user,
    staleTime: 120000,
  });

  useEffect(() => {
    if (!stats || hasChecked.current) return;
    hasChecked.current = true;

    const badges: { key: string; name: string; check: boolean }[] = [
      { key: "task_master", name: "Task Master", check: stats.completed >= 10 },
      { key: "speed_runner", name: "Speed Runner", check: stats.fast >= 3 },
      { key: "explorer", name: "Explorer", check: stats.domains >= 10 },
      { key: "marathon", name: "Marathon", check: stats.total >= 50 },
    ];

    const previouslyEarned = getEarnedBadges();
    const newlyEarned = badges.filter((b) => b.check && !previouslyEarned.includes(b.key));

    if (newlyEarned.length > 0) {
      saveEarnedBadges([...previouslyEarned, ...newlyEarned.map((b) => b.key)]);

      // Celebrate!
      setTimeout(() => {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["hsl(262, 83%, 58%)", "hsl(262, 83%, 68%)", "#FFD700"],
        });
        newlyEarned.forEach((b) => {
          toast.success(`🏆 New Badge: ${b.name}!`, {
            description: "Check your Achievements page",
            duration: 5000,
          });
        });
      }, 500);
    }
  }, [stats]);
}
