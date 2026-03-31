import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface PinnedTask {
  id: string;
  task_key: string;
  task_title: string;
  task_description: string | null;
  task_icon: string;
  task_action: string;
  task_tag: string;
  sort_order: number;
}

export function usePinnedTasks() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = ["pinned-tasks", user?.id];

  const { data: pinnedTasks = [], isLoading } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pinned_tasks")
        .select("*")
        .eq("user_id", user!.id)
        .order("sort_order");
      if (error) throw error;
      return data as PinnedTask[];
    },
  });

  const pinTask = useMutation({
    mutationFn: async (task: Omit<PinnedTask, "id" | "sort_order">) => {
      const { error } = await supabase.from("pinned_tasks").upsert(
        {
          user_id: user!.id,
          task_key: task.task_key,
          task_title: task.task_title,
          task_description: task.task_description,
          task_icon: task.task_icon,
          task_action: task.task_action,
          task_tag: task.task_tag,
          sort_order: pinnedTasks.length,
        },
        { onConflict: "user_id,task_key" }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success("Pinned to Quick Actions");
    },
    onError: () => toast.error("Failed to pin task"),
  });

  const unpinTask = useMutation({
    mutationFn: async (taskKey: string) => {
      const { error } = await supabase
        .from("pinned_tasks")
        .delete()
        .eq("user_id", user!.id)
        .eq("task_key", taskKey);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      toast.success("Unpinned from Quick Actions");
    },
    onError: () => toast.error("Failed to unpin task"),
  });

  const isPinned = (taskKey: string) => pinnedTasks.some((t) => t.task_key === taskKey);

  return { pinnedTasks, isLoading, pinTask, unpinTask, isPinned };
}
