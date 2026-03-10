import { AppShell } from "@/components/AppShell";
import { AgentChatInterface } from "@/components/agent/AgentChatInterface";

export default function AgentPage() {
  return (
    <AppShell>
      <div className="container mx-auto p-4 h-[calc(100vh-4rem)]">
        <AgentChatInterface />
      </div>
    </AppShell>
  );
}
