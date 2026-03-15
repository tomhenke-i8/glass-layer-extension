import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface TaskSubmission {
  id: string;
  user_id: string;
  submission_type: string;
  original_task_id: string | null;
  title: string;
  description: string | null;
  task_config: Record<string, unknown>;
  category: string;
  tags: string[];
  review_status: string;
  reviewer_notes: string | null;
  reviewed_at: string | null;
  pricing_type: string;
  price_cents: number;
  source_workflow_id: string | null;
  created_at: string;
  updated_at: string;
}

export function useTaskSubmissions() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const { data, error } = await supabase
      .from("task_submissions" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (!error && data) setSubmissions(data as unknown as TaskSubmission[]);
    setIsLoading(false);
  }, [user]);

  const submitCorrection = useCallback(async (
    originalTaskId: string,
    title: string,
    description: string,
    taskConfig: Record<string, unknown>,
    category: string
  ) => {
    if (!user) return;
    const { error } = await supabase.from("task_submissions" as any).insert({
      user_id: user.id,
      submission_type: "correction",
      original_task_id: originalTaskId,
      title,
      description,
      task_config: taskConfig,
      category,
    } as any);
    if (error) {
      toast.error("Failed to submit correction");
    } else {
      toast.success("Correction submitted for review! Thanks for improving Glass AI.");
    }
  }, [user]);

  const submitNewTask = useCallback(async (
    title: string,
    description: string,
    taskConfig: Record<string, unknown>,
    category: string,
    pricingType: 'free' | 'paid' = 'free',
    priceCents = 0
  ) => {
    if (!user) return;
    const { error } = await supabase.from("task_submissions" as any).insert({
      user_id: user.id,
      submission_type: "new_task",
      title,
      description,
      task_config: taskConfig,
      category,
      pricing_type: pricingType,
      price_cents: priceCents,
    } as any);
    if (error) {
      toast.error("Failed to submit task");
    } else {
      toast.success("Task submitted for review!");
    }
  }, [user]);

  return { submissions, isLoading, fetchSubmissions, submitCorrection, submitNewTask };
}
