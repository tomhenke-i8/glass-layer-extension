import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface OnboardingProgress {
  welcome_done: boolean;
  role_selected: boolean;
  user_role?: "individual" | "team_member" | "company_admin";
  extension_installed: boolean;
  first_task_run: boolean;
  connectors_linked: boolean;
  brand_imported: boolean;
}

const DEFAULT_PROGRESS: OnboardingProgress = {
  welcome_done: false,
  role_selected: false,
  extension_installed: false,
  first_task_run: false,
  connectors_linked: false,
  brand_imported: false,
};

export function useOnboardingProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["onboarding_progress", user?.id],
    queryFn: async (): Promise<OnboardingProgress> => {
      if (!user) return DEFAULT_PROGRESS;
      const { data, error } = await supabase
        .from("user_preferences" as any)
        .select("onboarding_progress")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return DEFAULT_PROGRESS;
      return { ...DEFAULT_PROGRESS, ...(data as any).onboarding_progress };
    },
    enabled: !!user,
  });

  const updateProgress = useMutation({
    mutationFn: async (updates: Partial<OnboardingProgress>) => {
      if (!user) throw new Error("Not authenticated");
      const current = query.data || DEFAULT_PROGRESS;
      const merged = { ...current, ...updates };
      const { error } = await supabase
        .from("user_preferences" as any)
        .upsert(
          { user_id: user.id, onboarding_progress: merged } as any,
          { onConflict: "user_id" }
        );
      if (error) throw error;
      return merged;
    },
    onSuccess: (merged) => {
      queryClient.setQueryData(["onboarding_progress", user?.id], merged);
      queryClient.invalidateQueries({ queryKey: ["user_preferences", user?.id] });
    },
  });

  const progress = query.data || DEFAULT_PROGRESS;
  const completedCount = [
    progress.welcome_done,
    progress.role_selected,
    progress.extension_installed,
    progress.first_task_run,
    progress.connectors_linked,
  ].filter(Boolean).length;

  const isCompanyUser = progress.user_role === "company_admin" || progress.user_role === "team_member";
  const totalSteps = isCompanyUser ? 6 : 5;

  return {
    progress,
    isLoading: query.isLoading,
    updateProgress: updateProgress.mutateAsync,
    isUpdating: updateProgress.isPending,
    completedCount,
    totalSteps,
    isCompanyUser,
    isFullyComplete: completedCount >= (isCompanyUser ? 6 : 5),
  };
}
