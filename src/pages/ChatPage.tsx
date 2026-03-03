import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  Sparkles,
  Loader2,
  Settings,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  Minus,
  Maximize2,
  Minimize2,
  GripVertical,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { startGuidance, endSession } from "@/lib/extension-bridge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface Step {
  instruction: string;
  status: "pending" | "active" | "done";
  selector?: string;
  targetText?: string;
}

export default function ChatPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [activeTab, setActiveTab] = useState<"chat" | "guidance">("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!query.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: query.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    const currentQuery = query.trim();
    setQuery("");
    setIsLoading(true);

    try {
      const result = await startGuidance(currentQuery);
      if (result.success && result.session) {
        setSteps(result.session.steps);
        setActiveTab("guidance");
        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I've created a ${result.session.steps.length}-step guidance plan for "${currentQuery}". Switch to the Guidance tab to follow along.`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        toast.success("Guidance session started!");
      } else {
        const assistantMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I understand you want help with "${currentQuery}". Install the Glass AI extension to get live on-page coaching with visual overlays.`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch {
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `I'd love to help with "${currentQuery}". Connect the Glass AI extension for live page analysis and visual guidance overlays.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndSession = async () => {
    await endSession();
    setSteps([]);
    setActiveTab("chat");
    toast.info("Session ended");
  };

  const progress = steps.length
    ? (steps.filter((s) => s.status === "done").length / steps.length) * 100
    : 0;

  const quickChips = [
    { label: "⚙️ Settings", goal: "Find my account settings" },
    { label: "🚫 Cancel", goal: "Cancel subscription" },
    { label: "🔑 Password", goal: "Change my password" },
    { label: "📥 Data", goal: "Download my data" },
  ];

  return (
    <div className="flex h-screen w-full bg-background">
      <div className="flex flex-col w-full max-w-2xl mx-auto border-x border-border/30">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/50 bg-card/60 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground">Glass AI</div>
              <div className="text-[11px] text-muted-foreground">Visual AI Companion</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => navigate("/settings")}
              className="p-2 rounded-lg hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex items-center border-b border-border/50 shrink-0 px-1">
          <button
            onClick={() => setActiveTab("chat")}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold transition-colors border-b-2",
              activeTab === "chat"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Chat
          </button>
          <button
            onClick={() => setActiveTab("guidance")}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold transition-colors border-b-2",
              activeTab === "guidance"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Guidance
            {steps.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-primary/20 text-primary">
                {steps.length}
              </span>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto min-h-0">
          {activeTab === "chat" ? (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto p-5 space-y-3 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                {messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-center py-16 gap-4">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <Sparkles className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        Glass AI Companion
                      </p>
                      <p className="text-sm text-muted-foreground mt-1.5 max-w-[320px]">
                        Ask me anything or describe a task you need help with on any webpage.
                      </p>
                    </div>
                  </div>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex animate-in slide-in-from-bottom-2 fade-in duration-200",
                      msg.role === "user" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-secondary/60 text-foreground border border-border/50 rounded-bl-md"
                      )}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-secondary/60 border border-border/50 rounded-2xl rounded-bl-md px-4 py-3">
                      <div className="flex gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>
          ) : (
            <div className="p-5 space-y-3">
              {steps.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-sm text-muted-foreground">
                    No active guidance session. Ask a question in Chat to start one.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                      <span>Progress</span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {steps.map((step, i) => (
                      <div
                        key={i}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl transition-all",
                          step.status === "active"
                            ? "bg-primary/10 border border-primary/30"
                            : step.status === "done"
                            ? "bg-primary/5"
                            : "bg-secondary/30"
                        )}
                      >
                        <div className="flex-shrink-0">
                          {step.status === "done" ? (
                            <CheckCircle2 className="w-4 h-4 text-primary" />
                          ) : step.status === "active" ? (
                            <div className="w-4 h-4 rounded-full border-2 border-primary animate-pulse" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                          )}
                        </div>
                        <span
                          className={cn(
                            "text-sm",
                            step.status === "active"
                              ? "text-foreground font-medium"
                              : step.status === "done"
                              ? "text-muted-foreground line-through"
                              : "text-muted-foreground"
                          )}
                        >
                          {step.instruction}
                        </span>
                        {step.status === "active" && (
                          <ArrowRight className="w-3.5 h-3.5 text-primary ml-auto" />
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={handleEndSession}
                    className="px-3 py-1.5 rounded-lg bg-destructive/10 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors"
                  >
                    End Session
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Quick chips — only when no messages */}
        {messages.length === 0 && activeTab === "chat" && (
          <div className="flex flex-wrap gap-2 px-5 pb-3 shrink-0">
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                onClick={() => {
                  setQuery(chip.goal);
                }}
                className="px-3 py-1.5 rounded-lg bg-secondary/50 border border-border/50 text-xs text-muted-foreground hover:bg-primary/10 hover:border-primary/30 hover:text-foreground transition-all"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Input bar */}
        <div className="border-t border-border/50 p-4 shrink-0 bg-card/40 backdrop-blur-sm">
          <div className="flex gap-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask anything..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !query.trim()}
              className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
