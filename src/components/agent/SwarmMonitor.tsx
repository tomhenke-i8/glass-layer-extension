import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useSwarmRun, SwarmChild } from "@/hooks/useSwarmRun";
import {
  GitBranch,
  CheckCircle2,
  XCircle,
  Loader2,
  Pause,
  Shield,
  ShieldAlert,
  X,
  Sparkles,
} from "lucide-react";

function statusIcon(status: string) {
  switch (status) {
    case "completed": return <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />;
    case "failed": return <XCircle className="h-3.5 w-3.5 text-destructive" />;
    case "cancelled": return <X className="h-3.5 w-3.5 text-muted-foreground" />;
    case "paused": return <Pause className="h-3.5 w-3.5 text-yellow-500" />;
    default: return <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />;
  }
}

function trustBadge(level: "high" | "low") {
  return level === "high" ? (
    <Badge variant="destructive" className="text-[9px] gap-0.5 px-1">
      <ShieldAlert className="h-2.5 w-2.5" /> Supervised
    </Badge>
  ) : (
    <Badge variant="secondary" className="text-[9px] gap-0.5 px-1">
      <Shield className="h-2.5 w-2.5" /> Auto
    </Badge>
  );
}

function ChildRunCard({ child }: { child: SwarmChild }) {
  const isDone = ["completed", "failed", "cancelled"].includes(child.status);

  return (
    <div className="flex items-center gap-2 p-2 rounded-md border bg-card/50">
      {statusIcon(child.status)}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium truncate">{child.label}</span>
          {trustBadge(child.trust_level)}
        </div>
        <p className="text-[10px] text-muted-foreground truncate mt-0.5">{child.goal}</p>
      </div>
      {!isDone && (
        <div className="w-12">
          <Progress value={child.current_step / Math.max(child.total_steps, 1) * 100} className="h-1" />
        </div>
      )}
    </div>
  );
}

export function SwarmMonitor() {
  const { swarmState, isLoading, cancelSwarm } = useSwarmRun();

  if (!swarmState.isSwarm) return null;

  const completed = swarmState.children.filter(c => c.status === "completed").length;
  const failed = swarmState.children.filter(c => c.status === "failed").length;
  const total = swarmState.children.length;
  const progress = total > 0 ? ((completed + failed) / total) * 100 : 0;

  return (
    <Card className="border-primary/20 bg-card/80 backdrop-blur">
      <CardHeader className="pb-2 pt-3 px-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-1.5">
            <GitBranch className="h-4 w-4 text-primary" />
            Swarm: {swarmState.parentGoal}
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">
              {completed}/{total} done
            </Badge>
            {swarmState.parentStatus === "executing" && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={cancelSwarm}>
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
        <Progress value={progress} className="h-1.5 mt-1" />
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-1.5">
        {swarmState.children.map(child => (
          <ChildRunCard key={child.id} child={child} />
        ))}

        {swarmState.synthesis && (
          <div className="mt-2 p-2 rounded-md bg-primary/5 border border-primary/20">
            <div className="flex items-center gap-1 mb-1">
              <Sparkles className="h-3 w-3 text-primary" />
              <span className="text-xs font-semibold text-primary">Synthesis</span>
            </div>
            <p className="text-xs text-foreground whitespace-pre-wrap">{swarmState.synthesis}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
