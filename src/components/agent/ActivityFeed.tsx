import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, Circle, XCircle, Clock, Pause, Play, X, Loader2, ShieldCheck } from "lucide-react";
import type { AgentRun, AgentAction } from "@/hooks/useAgentRun";

interface ActivityFeedProps {
  run: AgentRun | null;
  actions: AgentAction[];
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 className="h-4 w-4 text-green-500" />,
  failed: <XCircle className="h-4 w-4 text-destructive" />,
  pending: <Circle className="h-4 w-4 text-muted-foreground" />,
  executing: <Loader2 className="h-4 w-4 text-primary animate-spin" />,
};

const RUN_STATUS_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  planning: { label: "Planning", variant: "secondary" },
  executing: { label: "Executing", variant: "default" },
  awaiting_consent: { label: "Awaiting Approval", variant: "outline" },
  paused: { label: "Paused", variant: "secondary" },
  completed: { label: "Completed", variant: "default" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  failed: { label: "Failed", variant: "destructive" },
};

export function ActivityFeed({ run, actions, onPause, onResume, onCancel }: ActivityFeedProps) {
  if (!run) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          <p className="text-sm">No active agent. Start a task to see activity here.</p>
        </CardContent>
      </Card>
    );
  }

  const statusBadge = RUN_STATUS_BADGES[run.status] || { label: run.status, variant: "secondary" as const };
  const isActive = ["planning", "executing", "awaiting_consent"].includes(run.status);
  const isPaused = run.status === "paused";
  const progress = run.total_steps > 0 ? Math.round((run.current_step / run.total_steps) * 100) : 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Activity Feed</CardTitle>
          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate">{run.goal}</p>
        {/* Progress bar */}
        <div className="w-full bg-muted rounded-full h-2 mt-2">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Step {run.current_step} of {run.total_steps}
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Kill switch controls */}
        {(isActive || isPaused) && (
          <div className="flex gap-2">
            {isActive && (
              <Button variant="outline" size="sm" onClick={onPause} className="flex-1">
                <Pause className="h-3 w-3 mr-1" /> Pause
              </Button>
            )}
            {isPaused && (
              <Button variant="outline" size="sm" onClick={onResume} className="flex-1">
                <Play className="h-3 w-3 mr-1" /> Resume
              </Button>
            )}
            <Button variant="destructive" size="sm" onClick={onCancel} className="flex-1">
              <X className="h-3 w-3 mr-1" /> Cancel
            </Button>
          </div>
        )}

        {/* Actions list */}
        <ScrollArea className="max-h-[400px]">
          <div className="space-y-2">
            {actions.map((action) => (
              <div
                key={action.id}
                className={`flex items-start gap-3 rounded-lg border p-3 text-sm transition-colors ${
                  action.result_status === "pending" && action.step_index === run.current_step
                    ? "border-primary/50 bg-primary/5"
                    : ""
                }`}
              >
                <div className="mt-0.5">
                  {STATUS_ICONS[action.result_status] || STATUS_ICONS.pending}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{action.description}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">{action.action_type}</Badge>
                    {action.consent_given && (
                      <span className="flex items-center gap-1 text-xs text-green-600">
                        <ShieldCheck className="h-3 w-3" /> Approved
                      </span>
                    )}
                  </div>
                  {action.error_message && (
                    <p className="text-xs text-destructive mt-1">{action.error_message}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
