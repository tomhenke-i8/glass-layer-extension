import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface WorkflowStep {
  step_index: number;
  template_id?: string;
  label: string;
  goal: string;
  config: Record<string, unknown>;
  pass_output_as: "context" | "input" | "none";
}

export interface AgentWorkflow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  steps: WorkflowStep[];
  is_active: boolean;
  category: string;
  tags: string[];
  run_count: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useAgentWorkflows() {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<AgentWorkflow[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchWorkflows = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const { data } = await supabase
      .from("agent_workflows")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    setWorkflows((data || []) as unknown as AgentWorkflow[]);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    fetchWorkflows();
  }, [fetchWorkflows]);

  const createWorkflow = useCallback(async (
    name: string,
    description: string,
    steps: WorkflowStep[],
    category = "custom",
    tags: string[] = [],
  ) => {
    if (!user) return null;
    const { data, error } = await supabase
      .from("agent_workflows")
      .insert({
        user_id: user.id,
        name,
        description,
        steps: JSON.parse(JSON.stringify(steps)),
        category,
        tags,
      } as any)
      .select()
      .single();
    if (error) {
      toast.error("Failed to create workflow");
      return null;
    }
    toast.success("Workflow created!");
    await fetchWorkflows();
    return data as unknown as AgentWorkflow;
  }, [user, fetchWorkflows]);

  const runWorkflow = useCallback(async (workflowId: string) => {
    if (!user) return;
    const workflow = workflows.find(w => w.id === workflowId);
    if (!workflow || workflow.steps.length === 0) {
      toast.error("No steps in this workflow");
      return;
    }

    // Start the first step as an agent run
    const firstStep = workflow.steps[0];
    try {
      const { data, error } = await supabase.functions.invoke("agent-run", {
        body: {
          action: "start",
          goal: firstStep.goal,
          context: `[Workflow: ${workflow.name}] Step 1/${workflow.steps.length}: ${firstStep.label}`,
          workflow_id: workflowId,
          workflow_step_index: 0,
        },
      });
      if (error) throw error;

      // Update run count
      await supabase
        .from("agent_workflows")
        .update({ run_count: workflow.run_count + 1, last_run_at: new Date().toISOString() } as any)
        .eq("id", workflowId);

      toast.success(`Started workflow "${workflow.name}" — Step 1: ${firstStep.label}`);
      await fetchWorkflows();
    } catch (e: any) {
      toast.error(e.message || "Failed to start workflow");
    }
  }, [user, workflows, fetchWorkflows]);

  const deleteWorkflow = useCallback(async (workflowId: string) => {
    await supabase.from("agent_workflows").delete().eq("id", workflowId);
    toast.success("Workflow deleted");
    await fetchWorkflows();
  }, [fetchWorkflows]);

  return {
    workflows,
    isLoading,
    createWorkflow,
    runWorkflow,
    deleteWorkflow,
    fetchWorkflows,
  };
}
