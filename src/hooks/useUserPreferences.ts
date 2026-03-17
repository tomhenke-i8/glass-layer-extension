import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserPreferences {
  id: string;
  user_id: string;
  monitoring_mode: "always_on" | "on_demand";
  report_schedule: "daily" | "weekly" | "biweekly" | "none";
  report_time: string;
  report_dimensions: string[];
  consent_tier: "companion" | "copilot" | "autopilot";
  privacy_mode: "local" | "encrypted" | "enterprise";
  hipaa_mode: boolean;
  pii_masking: boolean;
  excluded_domains: string[];
  onboarding_completed: boolean;
  onboarding_completed_at: string | null;
  ai_coaching_style: string;
  retention_days: number;
  persona: string;
  active_context: string;
  active_surfaces: string[];
}

export function useUserPreferences() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["user_preferences", user?.id],
    queryFn: async (): Promise<UserPreferences | null> => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("user_preferences" as any)
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as any;
    },
    enabled: !!user,
  });

  const upsertMutation = useMutation({
    mutationFn: async (prefs: Partial<UserPreferences>) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("user_preferences" as any)
        .upsert({ user_id: user.id, ...prefs } as any, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_preferences", user?.id] });
    },
  });

  return {
    preferences: query.data,
    isLoading: query.isLoading,
    needsOnboarding: query.data === null || query.data?.onboarding_completed === false,
    savePreferences: upsertMutation.mutateAsync,
    isSaving: upsertMutation.isPending,
  };
}
