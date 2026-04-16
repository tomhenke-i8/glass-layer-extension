import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useSwarmRun } from "@/hooks/useSwarmRun";
import { GitBranch, Play, Loader2, Shield, FileCheck } from "lucide-react";

const SWARM_TEMPLATES = [
  {
    id: "compliance_tax",
    name: "Compliance / Tax Filing",
    description: "Parallel data gathering, regulation checking, form preparation, and validation",
    icon: FileCheck,
    agents: 4,
    trust: "mixed" as const,
  },
  {
    id: "research_to_action",
    name: "Research → Action",
    description: "Deep research + competitive analysis → insights → actionable drafts",
    icon: GitBranch,
    agents: 4,
    trust: "mixed" as const,
  },
];

export function SwarmLauncher() {
  const { startSwarm, isLoading, swarmState } = useSwarmRun();
  const [customGoal, setCustomGoal] = useState("");

  if (swarmState.isSwarm) return null;

  return (
    <div className="space-y-3">
      <div>
        <h4 className="text-xs font-semibold flex items-center gap-1.5">
          <GitBranch className="h-3.5 w-3.5 text-primary" />
          Launch a Swarm
        </h4>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          Multiple specialist agents working in parallel on complex goals
        </p>
      </div>

      {/* Templates */}
      <div className="grid gap-2">
        {SWARM_TEMPLATES.map(t => (
          <Card key={t.id} className="hover:border-primary/30 transition-colors cursor-pointer">
            <CardContent className="p-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <t.icon className="h-4 w-4 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-medium">{t.name}</p>
                  <p className="text-[10px] text-muted-foreground">{t.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge variant="outline" className="text-[9px]">{t.agents} agents</Badge>
                <Button
                  size="sm"
                  className="h-6 text-[10px] gap-1"
                  disabled={isLoading}
                  onClick={() => startSwarm(t.name, t.id)}
                >
                  {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                  Run
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Custom */}
      <div className="flex gap-2">
        <Input
          placeholder="Custom swarm goal..."
          value={customGoal}
          onChange={e => setCustomGoal(e.target.value)}
          className="text-xs h-8"
          onKeyDown={e => {
            if (e.key === "Enter" && customGoal.trim()) {
              startSwarm(customGoal.trim());
              setCustomGoal("");
            }
          }}
        />
        <Button
          size="sm"
          className="h-8 text-xs gap-1"
          disabled={isLoading || !customGoal.trim()}
          onClick={() => {
            startSwarm(customGoal.trim());
            setCustomGoal("");
          }}
        >
          {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <GitBranch className="h-3 w-3" />}
          Swarm
        </Button>
      </div>
    </div>
  );
}
