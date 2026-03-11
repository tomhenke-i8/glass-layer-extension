import { AgentChatInterface } from "@/components/agent/AgentChatInterface";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function AgentPage() {
  usePageTitle("Agent");
  return (
    <div className="container mx-auto p-4 h-[calc(100vh-4rem)]">
      <AgentChatInterface />
    </div>
  );
}
