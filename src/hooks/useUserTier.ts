import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type UserTier = "new" | "intermediate" | "power";

interface UserTierResult {
  tier: UserTier;
  sessionCount: number;
  isManualOverride: boolean;
}

export function useUserTier(): UserTierResult & { isLoading: boolean } {
  const { user } = useAuth();

  const { data: profile } = useQuery({
    queryKey: ["profile-tier", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("experience_tier")
        .eq("user_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user,
  });

  const { data: sessionCount = 0 } = useQuery({
    queryKey: ["session-count", user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count } = await supabase
        .from("coaching_sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);
      return count ?? 0;
    },
    enabled: !!user,
  });

  const manualTier = profile?.experience_tier as string | undefined;
  const isManualOverride = !!manualTier && manualTier !== "auto";

  let tier: UserTier;
  if (isManualOverride) {
    tier = manualTier as UserTier;
  } else if (sessionCount > 10) {
    tier = "power";
  } else if (sessionCount >= 4) {
    tier = "intermediate";
  } else {
    tier = "new";
  }

  return { tier, sessionCount, isManualOverride, isLoading: !profile && !!user };
}

/** Which nav items are visible per tier */
export const tierNavFilter: Record<UserTier, string[]> = {
  new: ["/dashboard", "/agent", "/campaigns", "/coach", "/chat", "/followups", "/download", "/billing"],
  intermediate: ["/dashboard", "/agent", "/campaigns", "/coach", "/chat", "/sessions", "/reports", "/followups", "/extension", "/download", "/billing", "/analytics"],
  power: ["/dashboard", "/agent", "/campaigns", "/templates", "/marketplace", "/coach", "/chat", "/sessions", "/reports", "/achievements", "/sharing", "/followups", "/settings", "/extension", "/download", "/billing", "/analytics", "/org"],
};
