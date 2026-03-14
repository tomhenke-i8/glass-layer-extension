import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Trash2, Workflow, ArrowRight, Loader2 } from "lucide-react";
import { useAgentWorkflows } from "@/hooks/useAgentWorkflows";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";
import { toast } from "sonner";

interface WorkflowLibraryProps {
  onRunWorkflow?: () => void;
}

export function WorkflowLibrary({ onRunWorkflow }: WorkflowLibraryProps) {
  const { workflows, isLoading, runWorkflow, deleteWorkflow } = useAgentWorkflows();
  const { maxConcurrentAgents } = useSubscriptionGating();

  const handleRun = async (id: string) => {
    if (maxConcurrentAgents === 0) {
      toast.error("Upgrade to Starter+ to run agent workflows");
      return;
    }
    await runWorkflow(id);
    onRunWorkflow?.();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (workflows.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-muted-foreground">
        <Workflow className="h-8 w-8 mx-auto mb-2 opacity-40" />
        <p>No workflows yet. Create one to chain agent tasks together.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {workflows.map(wf => (
        <Card key={wf.id} className="hover:border-primary/30 transition-colors">
          <CardContent className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-medium truncate">{wf.name}</h4>
                {wf.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{wf.description}</p>
                )}
                <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                  {wf.steps.map((step: any, i: number) => (
                    <span key={i} className="flex items-center gap-0.5">
                      <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                        {step.label}
                      </Badge>
                      {i < wf.steps.length - 1 && <ArrowRight className="h-2.5 w-2.5 text-muted-foreground" />}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] text-muted-foreground">
                    {wf.run_count} run{wf.run_count !== 1 ? "s" : ""}
                  </span>
                  {wf.tags.map(t => (
                    <Badge key={t} variant="outline" className="text-[9px]">{t}</Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="default" size="sm" onClick={() => handleRun(wf.id)} className="h-7 text-xs gap-1">
                  <Play className="h-3 w-3" /> Run
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteWorkflow(wf.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
