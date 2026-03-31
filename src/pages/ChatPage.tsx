import { useState, useRef, useEffect, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import {
  Send,
  Sparkles,
  Loader2,
  Settings,
  ExternalLink,
  Check,
  SkipForward,
  CheckCircle2,
  Paperclip,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { useQueryTracker } from "@/hooks/useQueryTracker";
import { useSearchParams } from "react-router-dom";
import { useCascade } from "@/components/AppShell";
import { useIsBrowsing } from "@/components/BrowsableRoute";
import ActivationPrompt from "@/components/ActivationPrompt";
import { useTourEngine } from "@/hooks/useTourEngine";
import { TourStopCard } from "@/components/tour/TourStopCard";
import type { TourStop } from "@/lib/tour-definitions";

interface GuidanceStep {
  description: string;
  url?: string;
  actionType?: string;
  targetText?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  steps?: GuidanceStep[];
  tourStop?: TourStop | null;
}

const GUEST_MESSAGE_LIMIT = 3;
const GUEST_MSG_KEY = "glass-guest-msgs";

function getGuestMessageCount(): number {
  try {
    return parseInt(localStorage.getItem(GUEST_MSG_KEY) || "0", 10);
  } catch { return 0; }
}

function incrementGuestMessageCount(): number {
  const next = getGuestMessageCount() + 1;
  try { localStorage.setItem(GUEST_MSG_KEY, String(next)); } catch {}
  return next;
}

export default function ChatPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  usePageTitle("Chat");
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeStepMap, setActiveStepMap] = useState<Record<string, number>>({});
  const [fontSize, setFontSize] = useState(14);
  const [showActivation, setShowActivation] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<{ role: string; content: string }[]>([]);
  const { trackQuery } = useQueryTracker();
  const { triggerCascade } = useCascade();
  const isBrowsing = useIsBrowsing();
  const tour = useTourEngine();

  // Inject a tour stop as a chat message
  const injectTourStop = useCallback((stop: TourStop) => {
    const msg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: stop.message,
      timestamp: new Date(),
      tourStop: stop,
    };
    setMessages(prev => [...prev, msg]);
  }, []);

  // Handle tour progression
  const handleTourAdvance = useCallback(() => {
    const next = tour.advanceTour();
    if (next) {
      if (next.route) navigate(next.route);
      setTimeout(() => injectTourStop(next), 600);
    }
  }, [tour, injectTourStop, navigate]);

  const handleTourChoice = useCallback((label: string) => {
    // Add user's choice as a message
    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      role: "user",
      content: label,
      timestamp: new Date(),
    }]);
    handleTourAdvance();
  }, [handleTourAdvance]);

  const handleTourResume = useCallback(() => {
    const next = tour.resumeFromPause();
    if (next) {
      if (next.route) navigate(next.route);
      setTimeout(() => injectTourStop(next), 600);
    }
  }, [tour, injectTourStop, navigate]);

  const handleExtensionChoice = useCallback((hasIt: boolean) => {
    // Advance to the appropriate style capture stop
    handleTourAdvance();
  }, [handleTourAdvance]);

  const handleStyleCaptureUrl = useCallback((url: string) => {
    tour.setStyleCaptureUrl(url);
    // Open in new tab for extension users
    const formatted = url.startsWith("http") ? url : `https://${url}`;
    window.open(formatted, "_blank");
    toast.success("Opened — click 2-3 things you love, then come back!");
    // Advance to closing
    setTimeout(() => handleTourAdvance(), 1000);
  }, [tour, handleTourAdvance]);

  // Pre-fill from marketplace trending query click
  useEffect(() => {
    const prefill = searchParams.get("q");
    if (prefill && !query && messages.length === 0) {
      setQuery(prefill);
    }
  }, [searchParams]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeStepMap]);

  const handleSend = async () => {
    if (!query.trim() || isLoading) return;

    // Guest message limit
    if (isBrowsing) {
      const count = getGuestMessageCount();
      if (count >= GUEST_MESSAGE_LIMIT) {
        setShowActivation(true);
        return;
      }
      incrementGuestMessageCount();
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: query.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    conversationRef.current.push({ role: "user", content: query.trim() });
    const currentQuery = query.trim();
    setQuery("");
    setIsLoading(true);
    trackQuery(currentQuery);

    try {
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: {
          mode: "chat",
          messages: conversationRef.current,
          goal: currentQuery,
        },
      });

      if (error) throw error;

      const reply = data?.response || data?.message || "I'm working on that…";
      const steps: GuidanceStep[] = data?.steps || data?.plan?.steps || [];

      conversationRef.current.push({ role: "assistant", content: reply });

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: reply,
        timestamp: new Date(),
        steps: steps.length > 0 ? steps : undefined,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      triggerCascade("first_chat");

      // Auto-activate first step
      if (steps.length > 0) {
        setActiveStepMap((prev) => ({ ...prev, [assistantMsg.id]: 0 }));
      }
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const advanceStep = (msgId: string) => {
    setActiveStepMap((prev) => {
      const msg = messages.find((m) => m.id === msgId);
      const current = prev[msgId] ?? 0;
      const total = msg?.steps?.length ?? 0;
      if (current + 1 >= total) {
        return { ...prev, [msgId]: total }; // mark complete
      }
      return { ...prev, [msgId]: current + 1 };
    });
  };

  const quickChips = [
    { label: "✨ Show me what Glass can do", goal: "__START_TOUR__" },
    { label: "🛠️ Build a landing page", goal: "Build me a simple landing page for my new product launch" },
    { label: "🧭 Walk me through SEO basics", goal: "Guide me through setting up SEO for my website step by step" },
    { label: "💡 What is a sales funnel?", goal: "What is a sales funnel and how does it work?" },
  ];

  const guestRemaining = isBrowsing ? Math.max(0, GUEST_MESSAGE_LIMIT - getGuestMessageCount()) : null;

  return (
    <div className="flex w-full bg-background" style={{ height: "calc(100vh - 4rem)", marginTop: "-2rem", marginBottom: "-2rem" }}>
      <ActivationPrompt open={showActivation} onClose={() => setShowActivation(false)} feature="unlimited chat" />
      <div className="flex flex-col w-full max-w-2xl mx-auto border-x border-border/30">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/50 bg-card/60 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground">Glass AI</div>
              <div className="text-[11px] text-muted-foreground">AI Agent Assistant</div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {/* Font size controls */}
            <div className="flex items-center gap-0.5 mr-1">
              <button
                onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                className="px-1.5 py-1 rounded text-[10px] font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                title="Decrease font size"
              >
                A−
              </button>
              <button
                onClick={() => setFontSize((s) => Math.min(22, s + 1))}
                className="px-1.5 py-1 rounded text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                title="Increase font size"
              >
                A+
              </button>
            </div>
            <button
              onClick={() => navigate("/settings")}
              className="p-2 rounded-lg hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent"
          style={{ fontSize: `${fontSize}px` }}
        >
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-16 gap-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-7 h-7 text-primary" />
              </div>
              <div>
                <p className="text-base font-semibold text-foreground">Glass AI Agent</p>
                <p className="text-sm text-muted-foreground mt-1.5 max-w-[320px]">
                  Tell me what you need done — I'll plan it, you approve it, and I'll handle the rest.
                </p>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className="animate-in slide-in-from-bottom-2 fade-in duration-200">
              {/* Message bubble */}
              <div className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-secondary/60 text-foreground border border-border/50 rounded-bl-md"
                  )}
                >
                  {msg.role === "assistant" ? (
                    <div>
                      <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-3 [&>p:last-child]:mb-0 [&>ul]:mb-3 [&>ol]:mb-3">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                      {/* Tour stop special UI */}
                      {msg.tourStop && (
                        <TourStopCard
                          stop={msg.tourStop}
                          hasExtension={tour.tourState.hasExtension}
                          isPaused={tour.tourState.isPaused}
                          onChoice={handleTourChoice}
                          onContinue={tour.tourState.isPaused ? handleTourResume : handleTourAdvance}
                          onEndTour={tour.endTour}
                          onExtensionChoice={handleExtensionChoice}
                          onStyleCaptureUrl={handleStyleCaptureUrl}
                        />
                      )}
                      {/* Auto-advance for normal tour stops (no special type, no pause) */}
                      {msg.tourStop && !msg.tourStop.type && !msg.tourStop.pauseAfter && msg === messages[messages.length - 1] && tour.tourState.isActive && (
                        <button
                          onClick={handleTourAdvance}
                          className="mt-3 flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
                        >
                          Next →
                        </button>
                      )}
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
              </div>

              {/* Step cards — rendered one at a time below the message */}
              {msg.steps && msg.steps.length > 0 && (
                <div className="mt-3 ml-2 space-y-2">
                  {msg.steps.map((step, i) => {
                    const activeIdx = activeStepMap[msg.id] ?? 0;
                    const isDone = i < activeIdx;
                    const isActive = i === activeIdx;
                    const isPending = i > activeIdx;
                    const allComplete = activeIdx >= msg.steps!.length;

                    if (isPending && !allComplete) return null;

                    return (
                      <div
                        key={i}
                        className={cn(
                          "flex gap-3 p-3.5 rounded-xl border transition-all animate-in slide-in-from-bottom-2 fade-in duration-200",
                          isActive && !allComplete
                            ? "bg-primary/8 border-primary/25"
                            : isDone || allComplete
                            ? "bg-secondary/30 border-border/30 opacity-70"
                            : "bg-secondary/20 border-border/20 opacity-50"
                        )}
                      >
                        {/* Step number / check */}
                        <div
                          className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5",
                            isDone || allComplete
                              ? "bg-primary/20 text-primary"
                              : isActive
                              ? "bg-primary text-primary-foreground"
                              : "bg-secondary text-muted-foreground"
                          )}
                        >
                          {isDone || allComplete ? <Check className="w-3.5 h-3.5" /> : i + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-primary/70 mb-1">
                            Step {i + 1} of {msg.steps!.length}
                          </div>
                          <p className="leading-relaxed">{step.description}</p>

                          {step.url && step.actionType === "navigate" && (
                            <a
                              href={step.url}
                              target={step.url.startsWith("/") ? "_self" : "_blank"}
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 mt-1.5 text-primary/80 text-xs hover:text-primary underline break-all"
                            >
                              {step.url}
                              {!step.url.startsWith("/") && <ExternalLink className="w-3 h-3 shrink-0" />}
                            </a>
                          )}

                          {/* Actions — only on active step */}
                          {isActive && !allComplete && (
                            <div className="flex gap-2 mt-3">
                              {step.url && step.actionType === "navigate" && (
                                step.url.startsWith("/") ? (
                                  <button
                                    onClick={() => {
                                      window.location.href = step.url!;
                                      advanceStep(msg.id);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                                  >
                                    Go There
                                  </button>
                                ) : (
                                  <a
                                    href={step.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    Go There
                                  </a>
                                )
                              )}
                              <button
                                onClick={() => advanceStep(msg.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
                              >
                                <Check className="w-3 h-3" />
                                Done
                              </button>
                              <button
                                onClick={() => advanceStep(msg.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary/60 text-muted-foreground text-xs font-medium hover:bg-secondary hover:text-foreground transition-colors"
                              >
                                <SkipForward className="w-3 h-3" />
                                Skip
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Completion card */}
                  {(activeStepMap[msg.id] ?? 0) >= msg.steps.length && (
                    <div className="flex items-center gap-3 p-3.5 rounded-xl bg-primary/10 border border-primary/25 animate-in slide-in-from-bottom-2 fade-in duration-200">
                      <CheckCircle2 className="w-6 h-6 text-primary shrink-0" />
                      <div>
                        <p className="font-semibold text-foreground">All done!</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          You've completed all {msg.steps.length} steps.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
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

        {/* Quick chips — only when no messages */}
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2 px-5 pb-3 shrink-0">
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                onClick={() => {
                  if (chip.goal === "__START_TOUR__") {
                    const firstStop = tour.startTour();
                    if (firstStop) injectTourStop(firstStop);
                  } else {
                    setQuery(chip.goal);
                  }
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
          <div className="flex gap-3 items-center">
            <label
              className="p-2.5 rounded-xl bg-secondary/60 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer"
              title="Attach file"
            >
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                className="hidden"
                accept=".txt,.md,.csv,.json,.pdf,.png,.jpg,.jpeg,.gif,.webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 10 * 1024 * 1024) {
                      toast.error("File must be under 10 MB");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const content = reader.result as string;
                      const prefix = file.type.startsWith("image/")
                        ? `[Attached image: ${file.name}]`
                        : `[Attached file: ${file.name}]\n\`\`\`\n${content.slice(0, 4000)}\n\`\`\``;
                      setQuery((prev) => (prev ? `${prev}\n${prefix}` : prefix));
                    };
                    if (file.type.startsWith("image/")) {
                      setQuery((prev) => (prev ? `${prev}\n[Attached image: ${file.name}]` : `[Attached image: ${file.name}]`));
                    } else {
                      reader.readAsText(file);
                    }
                  }
                  e.target.value = "";
                }}
              />
            </label>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask anything or describe your task…"
              className="flex-1 px-4 py-2.5 rounded-xl bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              disabled={isLoading}
            />
            {guestRemaining !== null && (
              <span className="text-[10px] text-muted-foreground whitespace-nowrap self-center">
                {guestRemaining > 0 ? `${guestRemaining} free left` : "Limit reached"}
              </span>
            )}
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
