import { useState } from "react";
import { AgentChatInterface } from "@/components/agent/AgentChatInterface";
import AgentRunHistory from "@/components/agent/AgentRunHistory";
import { WorkflowComposer } from "@/components/agent/WorkflowComposer";
import { WorkflowLibrary } from "@/components/agent/WorkflowLibrary";
import { SwarmMonitor } from "@/components/agent/SwarmMonitor";
import { SwarmLauncher } from "@/components/agent/SwarmLauncher";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bot, History, Workflow, Plus, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import ContextualNudge from "@/components/ContextualNudge";

export default function AgentPage() {
  usePageTitle("Agent");
  const [showComposer, setShowComposer] = useState(false);

  return (
    <div className="container mx-auto p-4 h-[calc(100vh-4rem)]">
      <Tabs defaultValue="agent" className="h-full flex flex-col">
        <TabsList className="w-fit">
          <TabsTrigger value="agent" className="gap-1.5 text-xs">
            <Bot className="h-3.5 w-3.5" />
            Agent
          </TabsTrigger>
          <TabsTrigger value="swarms" className="gap-1.5 text-xs">
            <GitBranch className="h-3.5 w-3.5" />
            Swarms
          </TabsTrigger>
          <TabsTrigger value="workflows" className="gap-1.5 text-xs">
            <Workflow className="h-3.5 w-3.5" />
            Workflows
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5 text-xs">
            <History className="h-3.5 w-3.5" />
            Results & History
          </TabsTrigger>
        </TabsList>

        <ContextualNudge surface="agent-workflows" trigger="milestone" className="mt-3" />

        <TabsContent value="agent" className="flex-1 mt-4">
          <SwarmMonitor />
          <AgentChatInterface />
        </TabsContent>

        <TabsContent value="swarms" className="flex-1 mt-4 overflow-y-auto">
          <div className="space-y-4">
            <SwarmMonitor />
            <SwarmLauncher />
          </div>
        </TabsContent>

        <TabsContent value="workflows" className="flex-1 mt-4 overflow-y-auto">
          {showComposer ? (
            <WorkflowComposer
              onClose={() => setShowComposer(false)}
              onWorkflowCreated={() => setShowComposer(false)}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold">Agent Workflows</h3>
                  <p className="text-xs text-muted-foreground">Chain multiple agent tasks into automated pipelines</p>
                </div>
                <Button size="sm" onClick={() => setShowComposer(true)} className="gap-1.5 text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  New Workflow
                </Button>
              </div>
              <WorkflowLibrary />
            </div>
          )}
        </TabsContent>

        <TabsContent value="history" className="flex-1 mt-4 overflow-y-auto">
          <AgentRunHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
}
