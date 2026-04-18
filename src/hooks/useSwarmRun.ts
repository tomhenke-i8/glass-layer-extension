import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface SwarmChild {
  id: string;
  goal: string;
  status: string;
  current_step: number;
  total_steps: number;
  label: string;
  trust_level: "high" | "low";
  workflow_step_index: number;
  error_message: string | null;
}

export interface SwarmState {
  parentRunId: string | null;
  parentGoal: string;
  parentStatus: string;
  children: SwarmChild[];
  synthesis: string | null;
  isSwarm: boolean;
}

export function useSwarmRun() {
  const { user } = useAuth();
  const [swarmState, setSwarmState] = useState<SwarmState>({
    parentRunId: null,
    parentGoal: "",
    parentStatus: "idle",
    children: [],
    synthesis: null,
    isSwarm: false,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Check for active swarm on mount
  useEffect(() => {
    if (!user) return;
    checkActiveSwarm();
  }, [user]);

  // Realtime subscription for child run updates
  useEffect(() => {
    if (!user || !swarmState.parentRunId) return;

    const channel = supabase
      .channel(`swarm-${swarmState.parentRunId}-${Math.random().toString(36).slice(2, 10)}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "agent_runs",
        filter: `parent_run_id=eq.${swarmState.parentRunId}`,
      }, (payload) => {
        const updated = payload.new as any;
        setSwarmState(prev => ({
          ...prev,
          children: prev.children.map(c =>
            c.id === updated.id
              ? { ...c, status: updated.status, current_step: updated.current_step, error_message: updated.error_message }
              : c
          ),
        }));

        // Auto-synthesize when all children complete
        const allDone = swarmState.children.every(c =>
          c.id === updated.id
            ? ["completed", "failed", "cancelled"].includes(updated.status)
            : ["completed", "failed", "cancelled"].includes(c.status)
        );
        if (allDone && swarmState.parentRunId) {
          synthesize(swarmState.parentRunId);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, swarmState.parentRunId, swarmState.children]);

  const checkActiveSwarm = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("agent_runs")
      .select("*")
      .eq("user_id", user.id)
      .eq("execution_mode", "swarm_coordinator")
      .in("status", ["planning", "executing", "awaiting_consent"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      const parent = data[0] as any;
      await fetchSwarmStatus(parent.id);
    }
  }, [user]);

  const fetchSwarmStatus = useCallback(async (parentRunId: string) => {
    const { data, error } = await supabase.functions.invoke("swarm-decompose", {
      body: { action: "status", parent_run_id: parentRunId },
    });
    if (error || !data) return;

    setSwarmState({
      parentRunId,
      parentGoal: data.parent?.goal?.replace("[SWARM] ", "") || "",
      parentStatus: data.parent?.status || "unknown",
      children: (data.children || []) as SwarmChild[],
      synthesis: null,
      isSwarm: true,
    });
  }, []);

  const startSwarm = useCallback(async (goal: string, template?: string) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("swarm-decompose", {
        body: { action: "decompose", goal, swarm_template: template },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
        return;
      }

      setSwarmState({
        parentRunId: data.parent_run.id,
        parentGoal: goal,
        parentStatus: "executing",
        children: (data.child_runs || []).map((c: any) => ({
          id: c.id,
          goal: c.goal,
          status: c.status,
          current_step: 0,
          total_steps: 1,
          label: c.label,
          trust_level: c.trust_level,
          workflow_step_index: c.workflow_step_index ?? 0,
          error_message: null,
        })),
        synthesis: null,
        isSwarm: true,
      });

      toast.success(`Swarm launched with ${data.subtask_count} parallel sub-agents`);
    } catch (e: any) {
      toast.error(e.message || "Failed to start swarm");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const synthesize = useCallback(async (parentRunId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("swarm-decompose", {
        body: { action: "synthesize", parent_run_id: parentRunId },
      });
      if (error) throw error;

      setSwarmState(prev => ({
        ...prev,
        parentStatus: data.status,
        synthesis: data.synthesis,
      }));

      if (data.all_complete) {
        toast.success("Swarm complete — synthesis ready");
      }
    } catch (e: any) {
      console.error("Synthesis failed:", e);
    }
  }, []);

  const cancelSwarm = useCallback(async () => {
    if (!swarmState.parentRunId) return;
    // Cancel all children + parent
    for (const child of swarmState.children) {
      if (!["completed", "failed", "cancelled"].includes(child.status)) {
        await supabase.functions.invoke("agent-run", {
          body: { action: "cancel", run_id: child.id },
        });
      }
    }
    await supabase
      .from("agent_runs")
      .update({ status: "cancelled", completed_at: new Date().toISOString() } as any)
      .eq("id", swarmState.parentRunId);

    setSwarmState({
      parentRunId: null,
      parentGoal: "",
      parentStatus: "idle",
      children: [],
      synthesis: null,
      isSwarm: false,
    });
    toast.info("Swarm cancelled");
  }, [swarmState]);

  return {
    swarmState,
    isLoading,
    startSwarm,
    cancelSwarm,
    synthesize,
    fetchSwarmStatus,
  };
}
