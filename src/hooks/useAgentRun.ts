import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { syncRunToCRM } from "@/lib/crm-hooks";

export interface AgentAction {
  id: string;
  run_id: string;
  step_index: number;
  action_type: string;
  description: string;
  target_url: string | null;
  screenshot_url: string | null;
  consent_required: boolean;
  consent_given: boolean;
  consent_at: string | null;
  result_status: string;
  result_data: Record<string, unknown>;
  error_message: string | null;
  executed_at: string | null;
  created_at: string;
}

export interface AgentRun {
  id: string;
  user_id: string;
  status: string;
  goal: string;
  plan_json: unknown[];
  current_step: number;
  total_steps: number;
  execution_mode: string;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export function useAgentRun() {
  const { user } = useAuth();
  const [activeRun, setActiveRun] = useState<AgentRun | null>(null);
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingConsent, setPendingConsent] = useState<AgentAction | null>(null);

  // Fetch active run on mount
  useEffect(() => {
    if (!user) return;
    fetchActiveRun();
  }, [user]);

  // Subscribe to realtime updates on agent_runs
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`agent-runs-realtime-${user.id}-${Math.random().toString(36).slice(2, 10)}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "agent_runs",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.eventType === "UPDATE" || payload.eventType === "INSERT") {
          const newRun = payload.new as AgentRun;
          setActiveRun(newRun);
          // Auto-sync to CRM when run completes
          if (newRun.status === "completed" && user) {
            syncRunToCRM(user.id, newRun.id, {
              goal: newRun.goal,
              actions: [], // Will be filled from actions state
            }).catch(() => {}); // Silent fail
          }
        }
      })
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "agent_actions",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.eventType === "INSERT") {
          setActions(prev => [...prev, payload.new as AgentAction]);
        } else if (payload.eventType === "UPDATE") {
          setActions(prev => prev.map(a => a.id === (payload.new as AgentAction).id ? payload.new as AgentAction : a));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  // Find next pending consent action
  useEffect(() => {
    if (!activeRun || activeRun.status !== "awaiting_consent") {
      setPendingConsent(null);
      return;
    }
    const next = actions.find(
      a => a.consent_required && !a.consent_given && a.result_status === "pending"
    );
    setPendingConsent(next || null);
  }, [activeRun, actions]);

  const fetchActiveRun = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("agent_runs")
      .select("*")
      .eq("user_id", user.id)
      .in("status", ["planning", "executing", "awaiting_consent"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (data && data.length > 0) {
      setActiveRun(data[0] as AgentRun);
      // Fetch actions for this run
      const { data: actionsData } = await supabase
        .from("agent_actions")
        .select("*")
        .eq("run_id", data[0].id)
        .order("step_index", { ascending: true });
      setActions((actionsData || []) as AgentAction[]);
    }
  }, [user]);

  const startRun = useCallback(async (goal: string, templateJson?: Record<string, unknown>) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("agent-run", {
        body: { action: "start", goal, template_json: templateJson },
      });
      if (error) throw error;
      if (data?.error) {
        // Structured failure diagnosis — feed error context to validate-output
        try {
          await supabase.functions.invoke("validate-output", {
            body: {
              output: data.message || data.error || "Agent failed to start",
              task_id: templateJson?.id || "agent-run-failure",
              source_function: "agent-run",
              error_context: {
                problem_statement: `Agent run failed to start for goal: "${goal.substring(0, 100)}"`,
                hypotheses: [
                  "Planning context unavailable or skill_id invalid",
                  "User tier limit exceeded",
                  "Edge function timeout or rate limit",
                ],
                isolation_result: data.error || data.message,
              },
            },
          });
        } catch {
          // Diagnostic persistence is best-effort
        }
        toast.error(data.message || data.error);
        return;
      }
      setActiveRun(data.run);
      toast.success("Agent started! Review actions before they execute.");
      await fetchActiveRun();
    } catch (e: any) {
      toast.error(e.message || "Failed to start agent");
    } finally {
      setIsLoading(false);
    }
  }, [user, fetchActiveRun]);

  const giveConsent = useCallback(async (actionId: string) => {
    if (!activeRun) return;
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("agent-run", {
        body: { action: "consent", run_id: activeRun.id, action_id: actionId },
      });
      if (error) throw error;
      toast.success("Action approved and executing...");
    } catch (e: any) {
      toast.error(e.message || "Failed to consent");
    } finally {
      setIsLoading(false);
    }
  }, [activeRun]);

  const pauseRun = useCallback(async () => {
    if (!activeRun) return;
    await supabase.functions.invoke("agent-run", {
      body: { action: "pause", run_id: activeRun.id },
    });
    toast.info("Agent paused");
  }, [activeRun]);

  const resumeRun = useCallback(async () => {
    if (!activeRun) return;
    await supabase.functions.invoke("agent-run", {
      body: { action: "resume", run_id: activeRun.id },
    });
    toast.info("Agent resumed");
  }, [activeRun]);

  const cancelRun = useCallback(async () => {
    if (!activeRun) return;
    await supabase.functions.invoke("agent-run", {
      body: { action: "cancel", run_id: activeRun.id },
    });
    setActiveRun(null);
    setActions([]);
    setPendingConsent(null);
    toast.info("Agent cancelled");
  }, [activeRun]);

  return {
    activeRun,
    actions,
    isLoading,
    pendingConsent,
    startRun,
    giveConsent,
    pauseRun,
    resumeRun,
    cancelRun,
    fetchActiveRun,
  };
}
