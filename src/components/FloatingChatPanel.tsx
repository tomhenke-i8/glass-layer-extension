import { useState, useRef, useCallback, useEffect } from "react";
import {
  X,
  Minus,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
  Loader2,
  Settings,
  LayoutDashboard,
  GripVertical,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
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

interface FloatingChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export default function FloatingChatPanel({
  isOpen,
  onClose,
  initialQuery = "",
}: FloatingChatPanelProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [activeTab, setActiveTab] = useState<"chat" | "guidance">("chat");

  // Panel position & size state
  const [position, setPosition] = useState({ x: 80, y: 80 });
  const [size, setSize] = useState({ width: 440, height: 560 });
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle initial query
  useEffect(() => {
    if (initialQuery && isOpen) {
      setQuery(initialQuery);
    }
  }, [initialQuery, isOpen]);

  // Drag handlers
  const handleDragStart = useCallback(
    (e: React.MouseEvent) => {
      if (isMaximized) return;
      setIsDragging(true);
      dragOffset.current = {
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      };
    },
    [position, isMaximized]
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      setPosition({
        x: Math.max(0, e.clientX - dragOffset.current.x),
        y: Math.max(0, e.clientY - dragOffset.current.y),
      });
    };
    const handleUp = () => setIsDragging(false);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isDragging]);

  // Resize handlers
  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      if (isMaximized) return;
      e.stopPropagation();
      setIsResizing(true);
      resizeStart.current = {
        x: e.clientX,
        y: e.clientY,
        w: size.width,
        h: size.height,
      };
    },
    [size, isMaximized]
  );

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (e: MouseEvent) => {
      setSize({
        width: Math.max(
          340,
          resizeStart.current.w + (e.clientX - resizeStart.current.x)
        ),
        height: Math.max(
          400,
          resizeStart.current.h + (e.clientY - resizeStart.current.y)
        ),
      });
    };
    const handleUp = () => setIsResizing(false);
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [isResizing]);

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
          content: `I understand you want help with "${currentQuery}". In the full extension, I'll analyze the page and generate step-by-step visual guidance. For now, try installing the Glass AI extension to get live on-page coaching.`,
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

  const toggleMaximize = () => {
    setIsMaximized(!isMaximized);
    setIsMinimized(false);
  };

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  if (!isOpen) return null;

  const progress = steps.length
    ? (steps.filter((s) => s.status === "done").length / steps.length) * 100
    : 0;

  const panelStyle = isMaximized
    ? { top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%" }
    : {
        top: position.y,
        left: position.x,
        width: size.width,
        height: isMinimized ? "auto" : size.height,
      };

  return (
    <div
      ref={panelRef}
      className={cn(
        "fixed z-50 flex flex-col rounded-xl border border-border bg-card shadow-2xl overflow-hidden",
        isMaximized && "rounded-none",
        isDragging && "cursor-grabbing select-none",
        "transition-shadow duration-200"
      )}
      style={{
        ...panelStyle,
        boxShadow:
          "0 0 40px hsl(var(--primary) / 0.1), 0 25px 50px -12px rgba(0,0,0,0.5)",
      }}
    >
      {/* Title bar — draggable */}
      <div
        onMouseDown={handleDragStart}
        className={cn(
          "flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/40 shrink-0",
          !isMaximized && "cursor-grab",
          isDragging && "cursor-grabbing"
        )}
      >
        <div className="flex items-center gap-2">
          <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">
            Glass AI Companion
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleMinimize}
            className="p-1 rounded hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleMaximize}
            className="p-1 rounded hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
          >
            {isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Tab bar */}
          <div className="flex items-center border-b border-border shrink-0">
            <button
              onClick={() => setActiveTab("chat")}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors border-b-2",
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
                "flex items-center gap-1.5 px-4 py-2 text-xs font-medium transition-colors border-b-2",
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
            <div className="ml-auto flex items-center gap-1 pr-2">
              <button
                onClick={() => {
                  onClose();
                  navigate("/dashboard");
                }}
                className="p-1.5 rounded hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
                title="Dashboard"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  onClose();
                  navigate("/settings");
                }}
                className="p-1.5 rounded hover:bg-secondary/80 text-muted-foreground hover:text-foreground transition-colors"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {activeTab === "chat" ? (
              <div className="flex flex-col h-full">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12 gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          Glass AI Companion
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">
                          Ask me anything or describe a task you need help with
                          on any webpage.
                        </p>
                      </div>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex",
                        msg.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary/60 text-foreground border border-border/50"
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-secondary/60 border border-border/50 rounded-lg px-3 py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            ) : (
              /* Guidance tab */
              <div className="p-4 space-y-3">
                {steps.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-sm text-muted-foreground">
                      No active guidance session. Ask a question in Chat to
                      start one.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Progress */}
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

                    {/* Steps */}
                    <div className="space-y-2">
                      {steps.map((step, i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-lg transition-all",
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

          {/* Input bar */}
          <div className="border-t border-border p-3 shrink-0">
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask anything..."
                className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                disabled={isLoading}
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !query.trim()}
                className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Resize handle — bottom-right corner */}
      {!isMaximized && !isMinimized && (
        <div
          onMouseDown={handleResizeStart}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
          style={{
            background:
              "linear-gradient(135deg, transparent 50%, hsl(var(--muted-foreground) / 0.3) 50%)",
          }}
        />
      )}
    </div>
  );
}
