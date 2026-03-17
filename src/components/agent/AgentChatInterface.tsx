import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Bot, User, Loader2, Zap, Wand2 } from "lucide-react";
import ChatAttachButton from "@/components/ChatAttachButton";
import { useAgentRun } from "@/hooks/useAgentRun";
import { useEarnedTrust } from "@/hooks/useEarnedTrust";
import { ConsentModal } from "./ConsentModal";
import { ActivityFeed } from "./ActivityFeed";
import { TrustPromotionBanner } from "./TrustPromotionBanner";
import AgentBuilderChat, { type AgentSpec } from "./AgentBuilderChat";
import OutreachDraftReview from "./OutreachDraftReview";
import { syncOutreachToCRM } from "@/lib/crm-hooks";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  outreachData?: any;
}

const QUICK_TASKS = [
  { label: "Influencer Outreach", goal: "Run an influencer outreach campaign: identify 5 relevant tech/AI influencers, generate a revenue-leak audit for each, pick the best outreach channel (X DM, LinkedIn, YouTube business email, or contact form), draft personalized messages with the audit attached, and queue them for my review before sending. Create CRM records for each target." },
  { label: "LinkedIn Outreach", goal: "Send personalized LinkedIn connection requests to 5 people in my industry" },
  { label: "Email Follow-ups", goal: "Draft follow-up emails for all unanswered emails from this week" },
  { label: "Site Audit Lead Gen", goal: "Find 10 SaaS websites in my niche, run a quick site audit on each, identify the top 3 with the most improvement opportunities, and draft outreach emails offering our detailed audit report" },
  { label: "Calendar Cleanup", goal: "Review my calendar for the next week and suggest schedule optimizations" },
];

export function AgentChatInterface() {
  const [showBuilder, setShowBuilder] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hey! I'm Glass AI — your autonomous agent. Tell me what you'd like me to do, and I'll plan it out step by step. You'll approve each action before I execute it.\n\nTry something like: \"Send a LinkedIn outreach campaign\" or \"Organize my weekly schedule\".",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const {
    activeRun, actions, isLoading, pendingConsent,
    startRun, giveConsent, pauseRun, resumeRun, cancelRun,
  } = useAgentRun();

  const {
    pendingPromotion, recordRun, acceptPromotion, dismissPromotion,
  } = useEarnedTrust();

  // Detect outreach_draft actions and surface the review UI
  useEffect(() => {
    const outreachAction = actions.find(
      a => a.action_type === "outreach_draft" && a.result_status === "completed" && a.result_data
    );
    if (outreachAction?.result_data) {
      const data = outreachAction.result_data as any;
      // Only add if not already shown
      const alreadyShown = messages.some(m => m.id === `outreach-${outreachAction.id}`);
      if (!alreadyShown && data.target_name && data.drafts) {
        setMessages(prev => [...prev, {
          id: `outreach-${outreachAction.id}`,
          role: "assistant",
          content: `📨 Outreach drafts ready for **${data.target_name}** — review and edit before approving.`,
          timestamp: new Date(),
          outreachData: data,
        }]);
      }
    }
  }, [actions]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, actions]);

  useEffect(() => {
    if (!activeRun) return;
    if (activeRun.status === "completed") {
      addMessage("system", `✅ Task completed: "${activeRun.goal}" — ${activeRun.total_steps} steps executed successfully.`);
      recordRun({ taskType: activeRun.goal.slice(0, 50), success: true });
    } else if (activeRun.status === "failed") {
      addMessage("system", `❌ Task failed: ${activeRun.error_message || "An error occurred"}`);
      recordRun({ taskType: activeRun.goal.slice(0, 50), success: false });
    }
  }, [activeRun?.status]);

  const addMessage = (role: ChatMessage["role"], content: string) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role, content, timestamp: new Date(),
    }]);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    addMessage("user", trimmed);
    setInput("");
    addMessage("assistant", `Got it! I'm planning how to execute: "${trimmed}". I'll break this into steps and ask for your approval before each action.`);
    await startRun(trimmed);
  };

  const handleQuickTask = async (goal: string) => {
    if (isLoading || activeRun) return;
    addMessage("user", goal);
    addMessage("assistant", `Starting task: "${goal}". Planning steps now...`);
    await startRun(goal);
  };

  const handleBuilderDeploy = async (spec: AgentSpec) => {
    setShowBuilder(false);
    const goal = `[Custom Agent] ${spec.name}: ${spec.description}`;
    addMessage("system", `🛠️ Deploying custom agent: "${spec.name}"`);
    await startRun(goal, spec as unknown as Record<string, unknown>);
  };

  // ── Builder mode ──
  if (showBuilder) {
    return (
      <div className="h-full">
        <AgentBuilderChat
          onBack={() => setShowBuilder(false)}
          onDeploy={handleBuilderDeploy}
        />
      </div>
    );
  }

  // ── Normal agent chat ──
  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      <div className="flex-1 flex flex-col">
        <Card className="flex-1 flex flex-col">
          <CardContent className="flex-1 flex flex-col p-4 gap-4">
            <TrustPromotionBanner
              promotion={pendingPromotion}
              onAccept={(taskType, newTier) => acceptPromotion({ taskType, newTier })}
              onDismiss={dismissPromotion}
            />

            <ScrollArea className="flex-1 min-h-0">
              <div className="space-y-4 pr-4">
                {messages.map((msg) => (
                  <div key={msg.id}>
                    <div className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                      {msg.role !== "user" && (
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <Bot className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <div className={`rounded-lg px-4 py-2 max-w-[80%] text-sm whitespace-pre-wrap ${
                        msg.role === "user" ? "bg-primary text-primary-foreground"
                          : msg.role === "system" ? "bg-muted text-muted-foreground italic"
                          : "bg-muted"
                      }`}>
                        {msg.content}
                      </div>
                      {msg.role === "user" && (
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    {msg.outreachData && (
                      <div className="mt-3 ml-11">
                        <OutreachDraftReview
                          data={msg.outreachData}
                          onApprove={async (channel, draft, edits) => {
                            addMessage("system", `✅ Outreach to ${msg.outreachData.target_name} via ${channel} approved & queued.`);
                            // Auto-create CRM records
                            try {
                              await syncOutreachToCRM({
                                targetName: msg.outreachData.target_name,
                                channel,
                                draft: draft as any,
                                edits,
                                auditLink: msg.outreachData.audit_link,
                                runId: activeRun?.id,
                              });
                              addMessage("system", `📋 CRM updated — contact, company, and deal created for ${msg.outreachData.target_name}.`);
                            } catch (e) {
                              console.error("CRM sync failed:", e);
                            }
                          }}
                          onRegenerate={(channel) => {
                            addMessage("user", `Regenerate ${channel} draft for ${msg.outreachData.target_name}`);
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={scrollRef} />
              </div>
            </ScrollArea>

            {/* Quick tasks + Build Custom Agent button */}
            {!activeRun && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {QUICK_TASKS.map((task) => (
                    <Button
                      key={task.label}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickTask(task.goal)}
                      disabled={isLoading}
                      className="text-xs"
                    >
                      <Zap className="h-3 w-3 mr-1" />
                      {task.label}
                    </Button>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowBuilder(true)}
                  className="w-full text-xs gap-1.5 border border-primary/20 bg-primary/5 hover:bg-primary/10"
                >
                  <Wand2 className="h-3.5 w-3.5 text-primary" />
                  Build Custom Agent — co-design with AI
                </Button>
              </div>
            )}

            <div>
              <ChatAttachButton attachedFile={attachedFile} onFileAttach={setAttachedFile} />
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={attachedFile ? "Describe what to do with this file..." : activeRun ? "Agent is running..." : "What should I do for you?"}
                  disabled={isLoading || !!activeRun}
                  className="flex-1"
                />
                <Button type="submit" size="icon" disabled={isLoading || !input.trim() || !!activeRun}>
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="w-full lg:w-80 flex-shrink-0">
        <ActivityFeed
          run={activeRun}
          actions={actions}
          onPause={pauseRun}
          onResume={resumeRun}
          onCancel={cancelRun}
        />
      </div>

      <ConsentModal
        action={pendingConsent}
        onConsent={giveConsent}
        onCancel={cancelRun}
        isLoading={isLoading}
      />
    </div>
  );
}
