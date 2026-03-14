import { AgentChatInterface } from "@/components/agent/AgentChatInterface";
import AgentRunHistory from "@/components/agent/AgentRunHistory";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bot, History } from "lucide-react";

export default function AgentPage() {
  usePageTitle("Agent");
  return (
    <div className="container mx-auto p-4 h-[calc(100vh-4rem)]">
      <Tabs defaultValue="agent" className="h-full flex flex-col">
        <TabsList className="w-fit">
          <TabsTrigger value="agent" className="gap-1.5 text-xs">
            <Bot className="h-3.5 w-3.5" />
            Agent
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5 text-xs">
            <History className="h-3.5 w-3.5" />
            Results & History
          </TabsTrigger>
        </TabsList>
        <TabsContent value="agent" className="flex-1 mt-4">
          <AgentChatInterface />
        </TabsContent>
        <TabsContent value="history" className="flex-1 mt-4 overflow-y-auto">
          <AgentRunHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
}
