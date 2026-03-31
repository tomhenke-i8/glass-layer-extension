/**
 * AgentRunHistory — Shows completed agent runs with full step history,
 * outcomes, and downloadable artifacts.
 * 
 * This solves the "where do I see results?" gap — every agent run
 * produces a reviewable record with steps, timing, and outputs.
 */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2, XCircle, Clock, ChevronDown, ChevronUp,
  FileText, Download, Eye, Bot, Calendar, Zap, Shield,
  ArrowRight, Loader2, ExternalLink
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface RunWithActions {
  id: string;
  goal: string;
  status: string;
  total_steps: number;
  current_step: number;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  execution_mode: string;
  plan_json: unknown;
  actions: {
    id: string;
    step_index: number;
    action_type: string;
    description: string;
    result_status: string;
    result_data: Record<string, unknown> | null;
    error_message: string | null;
    consent_given: boolean;
    executed_at: string | null;
    target_url: string | null;
    screenshot_url: string | null;
  }[];
}

export default function AgentRunHistory() {
  const { user } = useAuth();
  const [expandedRun, setExpandedRun] = useState<string | null>(null);

  const { data: runs = [], isLoading } = useQuery({
    queryKey: ["agent-run-history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data: runsData, error: runsError } = await supabase
        .from("agent_runs")
        .select("*")
        .eq("user_id", user.id)
        .in("status", ["completed", "failed", "cancelled"])
        .order("completed_at", { ascending: false })
        .limit(50);

      if (runsError) throw runsError;
      if (!runsData?.length) return [];

      // Fetch actions for all runs
      const runIds = runsData.map(r => r.id);
      const { data: actionsData } = await supabase
        .from("agent_actions")
        .select("*")
        .in("run_id", runIds)
        .order("step_index", { ascending: true });

      // Merge actions into runs
      return runsData.map(run => ({
        ...run,
        actions: (actionsData || [])
          .filter(a => a.run_id === run.id)
          .map(a => ({
            ...a,
            result_data: a.result_data as Record<string, unknown> | null,
          })),
      })) as RunWithActions[];
    },
    enabled: !!user,
  });

  const formatDuration = (start: string, end: string | null) => {
    if (!end) return "—";
    const ms = new Date(end).getTime() - new Date(start).getTime();
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ${seconds % 60}s`;
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getResultArtifacts = (run: RunWithActions) => {
    const artifacts: { label: string; type: string; data: unknown }[] = [];
    run.actions.forEach(action => {
      if (action.result_data && Object.keys(action.result_data).length > 0) {
        artifacts.push({
          label: action.description,
          type: action.action_type,
          data: action.result_data,
        });
      }
    });
    return artifacts;
  };

  const downloadResults = (run: RunWithActions) => {
    const report = {
      agent_run: {
        goal: run.goal,
        status: run.status,
        started: run.started_at,
        completed: run.completed_at,
        duration: formatDuration(run.started_at, run.completed_at),
        total_steps: run.total_steps,
      },
      steps: run.actions.map(a => ({
        step: a.step_index + 1,
        action: a.description,
        type: a.action_type,
        status: a.result_status,
        approved: a.consent_given,
        result: a.result_data,
        error: a.error_message,
        executed_at: a.executed_at,
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agent-run-${run.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground mt-2">Loading agent history...</p>
        </CardContent>
      </Card>
    );
  }

  if (runs.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Bot className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">No completed runs yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
              When you run an agent task, the full execution history — every step, approval, and output — appears here for review.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Try: "Audit my website" or "Draft a patent application"
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Agent Run History</h3>
        <Badge variant="outline" className="text-[10px]">
          {runs.length} runs
        </Badge>
      </div>

      <div className="space-y-2">
        {runs.map((run) => {
          const isExpanded = expandedRun === run.id;
          const artifacts = getResultArtifacts(run);
          const successfulSteps = run.actions.filter(a => a.result_status === "completed").length;
          const failedSteps = run.actions.filter(a => a.result_status === "failed").length;

          return (
            <Card
              key={run.id}
              className={cn(
                "transition-all",
                isExpanded && "ring-1 ring-primary/20"
              )}
            >
              {/* Summary row */}
              <button
                onClick={() => setExpandedRun(isExpanded ? null : run.id)}
                className="w-full text-left p-4"
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                    run.status === "completed" ? "bg-primary/10" : "bg-destructive/10"
                  )}>
                    {run.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <XCircle className="h-4 w-4 text-destructive" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {run.goal}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(run.started_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(run.started_at, run.completed_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        {successfulSteps}/{run.total_steps} steps
                      </span>
                      {artifacts.length > 0 && (
                        <span className="flex items-center gap-1 text-primary">
                          <FileText className="h-3 w-3" />
                          {artifacts.length} outputs
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                </div>
              </button>

              {/* Expanded detail */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 pb-4 space-y-3 border-t border-border pt-3">
                      {/* Error message */}
                      {run.error_message && (
                        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3">
                          <p className="text-xs text-destructive">{run.error_message}</p>
                        </div>
                      )}

                      {/* Steps timeline */}
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                          Execution Steps
                        </p>
                        {run.actions.map((action, i) => (
                          <div
                            key={action.id}
                            className="flex items-start gap-2.5 p-2.5 rounded-lg bg-secondary/30 border border-border/30"
                          >
                            <span className={cn(
                              "w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5",
                              action.result_status === "completed"
                                ? "bg-primary/10 text-primary"
                                : action.result_status === "failed"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-muted-foreground"
                            )}>
                              {i + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-foreground">{action.description}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-[9px] py-0 px-1.5">
                                  {action.action_type}
                                </Badge>
                                {action.consent_given && (
                                  <span className="flex items-center gap-0.5 text-[9px] text-primary">
                                    <Shield className="h-2.5 w-2.5" /> Approved
                                  </span>
                                )}
                                {action.result_status === "completed" && (
                                  <span className="text-[9px] text-primary">✓ Done</span>
                                )}
                                {action.result_status === "failed" && (
                                  <span className="text-[9px] text-destructive">✗ Failed</span>
                                )}
                              </div>
                              {action.error_message && (
                                <p className="text-[10px] text-destructive mt-1">{action.error_message}</p>
                              )}
                              {action.target_url && (
                                <a
                                  href={action.target_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] text-primary hover:underline flex items-center gap-0.5 mt-1"
                                >
                                  <ExternalLink className="h-2.5 w-2.5" />
                                  {action.target_url}
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Artifacts / outputs */}
                      {artifacts.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                            Outputs & Artifacts
                          </p>
                          {artifacts.map((artifact, i) => (
                            <div key={i} className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                              <p className="text-xs font-medium text-foreground">{artifact.label}</p>
                              <pre className="text-[10px] text-muted-foreground mt-1 overflow-x-auto max-h-32 whitespace-pre-wrap">
                                {typeof artifact.data === "string"
                                  ? artifact.data
                                  : JSON.stringify(artifact.data, null, 2)}
                              </pre>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Download button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadResults(run)}
                        className="w-full text-xs gap-1.5"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Full Report (JSON)
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
