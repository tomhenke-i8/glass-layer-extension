import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  X,
  Minus,
  Maximize2,
  Minimize2,
  Send,
  Sparkles,
  Loader2,
  Paperclip,
  Settings,
  LayoutDashboard,
  GripVertical,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  Eye, Compass, Chrome, Monitor,
} from "lucide-react";
import VoiceInputButton from "@/components/VoiceInputButton";
import { useNavigate } from "react-router-dom";
import { startGuidance, endSession, isChromeExtension, showHighlightsViaExtension, clearHighlightsViaExtension } from "@/lib/extension-bridge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import GuideMeButton, { type GuidanceStep } from "./chat/GuideMeButton";
import PageHighlights, {
  findPageElements,
  type HighlightTarget,
} from "./PageHighlights";

interface IntentOption {
  intent: "answer" | "guide" | "build";
  icon: string;
  label: string;
  description: string;
  followup_prompt: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  highlights?: Array<{ text?: string; selector?: string; label: string; description?: string }>;
  guidanceOffer?: GuidanceOffer | null;
  intentOptions?: IntentOption[] | null;
}

interface GuidanceOffer {
  target_type: "in_app" | "external";
  external_domain?: string | null;
  walkthrough_title: string;
  steps: Array<{ instruction: string; route?: string; target_text?: string }>;
  prefill_fields?: Array<{ field_name: string; remembered_value: string; step_index?: number }>;
}

interface Step {
  instruction: string;
  status: "pending" | "active" | "done";
  selector?: string;
  targetText?: string;
  route?: string;
}

// Track guidance context for external vs in-app
interface GuidanceContext {
  target_type: "in_app" | "external";
  external_domain?: string | null;
}

interface FloatingChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

// Smart page-aware response generator
function generatePageAwareResponse(
  query: string
): { content: string; highlights: ChatMessage["highlights"] } {
  const q = query.toLowerCase();

  // Scan the current page for context
  const pageTitle = document.title;
  const navLinks = Array.from(
    document.querySelectorAll("nav a, nav button, header a")
  )
    .map((el) => ({
      text: el.textContent?.trim() || "",
      href: (el as HTMLAnchorElement).href || "",
    }))
    .filter((l) => l.text.length > 0);

  const buttons = Array.from(
    document.querySelectorAll(
      "button, a[class*='btn'], a[class*='button'], a[class*='primary']"
    )
  )
    .map((el) => ({
      text: el.textContent?.trim() || "",
      href: (el as HTMLAnchorElement).href || "",
    }))
    .filter((l) => l.text.length > 0 && l.text.length < 50);

  // Demo-related queries
  if (q.includes("demo") || q.includes("see it") || q.includes("action") || q.includes("try") || q.includes("preview")) {
    const highlights: ChatMessage["highlights"] = [];
    let content = "I found what you're looking for! Here on this page:\n\n";

    const demoLink = navLinks.find((l) =>
      l.text.toLowerCase().includes("demo")
    );
    const seeItBtn = buttons.find(
      (b) =>
        b.text.toLowerCase().includes("see it") ||
        b.text.toLowerCase().includes("action")
    );

    if (seeItBtn) {
      highlights.push({ text: "See It In Action", label: "Interactive Preview", description: "Click this button to watch a live walkthrough of Glass AI in action. You'll see how the overlay highlights elements and guides you step-by-step — no extension needed." });
      content += "**1.** The **\"See It In Action\"** button takes you to a visual demo.\n\n";
    }
    if (demoLink) {
      highlights.push({ text: "Demo", label: "Full Demo Page", description: "This link opens the interactive demo page where you can try Glass AI's guidance system yourself. It simulates real coaching scenarios so you can experience the product firsthand." });
      content += `**${highlights.length}.** The **"Demo"** link in the navigation opens the full interactive demo.\n\n`;
    }

    if (highlights.length > 0) {
      content += "👆 *I've highlighted these elements on the page for you.*";
      return { content, highlights };
    }
  }

  // Extension/download queries
  if (q.includes("extension") || q.includes("download") || q.includes("install") || q.includes("get")) {
    const highlights: ChatMessage["highlights"] = [];
    let content = "";

    const getExtBtn = buttons.find(
      (b) =>
        b.text.toLowerCase().includes("extension") ||
        b.text.toLowerCase().includes("get")
    );
    const dlLink = navLinks.find((l) =>
      l.text.toLowerCase().includes("download") ||
      l.text.toLowerCase().includes("extension")
    );

    if (getExtBtn) {
      highlights.push({ text: "Get Extension", label: "Download Extension", description: "Click here to download the Glass AI browser extension. Once installed, it creates a transparent overlay on any webpage so you can get real-time, visual step-by-step guidance." });
    } else if (dlLink) {
      highlights.push({ text: dlLink.text, label: "Download", description: "This takes you to the extension download page. Install it in Chrome, Edge, or Brave to start getting AI guidance on any website." });
    }

    if (highlights.length > 0) {
      content = "Here's where to get the extension:\n\n**Click the highlighted button** to download Glass AI for your browser.\n\n👆 *I've highlighted it on the page for you.*";
      return { content, highlights };
    }
  }

  // Features queries
  if (q.includes("feature") || q.includes("what can") || q.includes("how does") || q.includes("capabilities")) {
    const highlights: ChatMessage["highlights"] = [];
    const featLink = navLinks.find((l) =>
      l.text.toLowerCase().includes("feature")
    );
    if (featLink) {
      highlights.push({ text: "Features", label: "Features Overview", description: "Click here to explore all of Glass AI's capabilities — from visual step-by-step coaching to the Second Brain passive observer that captures your digital activity." });
    }
    return {
      content: "Glass AI can guide you step-by-step through any web task with visual cues.\n\n" +
        (highlights.length > 0 ? "**Check out the Features section** I've highlighted for the full breakdown.\n\n👆 *Highlighted on the page.*" : "Scroll down to the Features section to see everything Glass AI can do."),
      highlights,
    };
  }

  // Dashboard / login queries
  if (q.includes("dashboard") || q.includes("log in") || q.includes("login") || q.includes("sign in") || q.includes("account")) {
    const highlights: ChatMessage["highlights"] = [];
    const dashLink = navLinks.find((l) =>
      l.text.toLowerCase().includes("dashboard")
    );
    if (dashLink) {
      highlights.push({ text: "Dashboard", label: "Your Dashboard", description: "Click here to access your personal command center. You'll see your coaching history, session analytics, and can launch new guided tasks from there." });
    }
    return {
      content: "You can access your dashboard from the navigation bar.\n\n" +
        (highlights.length > 0 ? "👆 *I've highlighted the link for you.*" : "Look for the **Dashboard** link in the top navigation."),
      highlights,
    };
  }

  // Use Cases queries  
  if (q.includes("use case") || q.includes("examples") || q.includes("what for")) {
    const highlights: ChatMessage["highlights"] = [];
    const ucLink = navLinks.find((l) =>
      l.text.toLowerCase().includes("use case")
    );
    if (ucLink) {
      highlights.push({ text: "Use Cases", label: "Real-World Examples", description: "Browse concrete examples of how Glass AI helps with taxes, healthcare portals, financial tools, and more. Each use case shows the guidance system in action." });
    }
    return {
      content: "Glass AI works for taxes, healthcare, finance, travel — any complex web task.\n\n" +
        (highlights.length > 0 ? "**Check the Use Cases section** I've highlighted.\n\n👆 *Highlighted on the page.*" : "Scroll down to the Use Cases section for examples."),
      highlights,
    };
  }

  // Generic — scan the page and describe what's available
  const availableLinks = navLinks
    .slice(0, 6)
    .map((l) => `**${l.text}**`)
    .join(", ");

  return {
    content: `I can see this page has: ${availableLinks}.\n\nTry asking me something specific like:\n- "Where's the demo?"\n- "How do I get the extension?"\n- "Show me the features"\n\nI'll highlight the relevant elements right on the page! 🎯`,
    highlights: [],
  };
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
  const [highlightTargets, setHighlightTargets] = useState<HighlightTarget[]>([]);
  const [guidanceContext, setGuidanceContext] = useState<GuidanceContext | null>(null);

  // Highlight the active guidance step's target element on the page
  const highlightActiveStep = useCallback((stepsToCheck: Step[]) => {
    const activeStep = stepsToCheck.find(s => s.status === "active");
    if (!activeStep) {
      setHighlightTargets([]);
      return;
    }
    // Build a highlight query from the step
    const queries = [{
      text: activeStep.targetText,
      selector: activeStep.selector,
      label: activeStep.instruction,
      description: "Click here to continue",
    }];

    // Try extension first for external pages
    if (isChromeExtension() && guidanceContext?.target_type === "external") {
      showHighlightsViaExtension(queries).catch(() => {});
    }

    // For in-app, use React overlay
    setTimeout(() => {
      const found = findPageElements(queries);
      if (found.length > 0) {
        setHighlightTargets(found);
      }
    }, 500);
  }, [guidanceContext]);

  // Mark the current active step as done and advance to next
  const advanceStep = useCallback(() => {
    setSteps(prev => {
      const activeIdx = prev.findIndex(s => s.status === "active");
      if (activeIdx === -1) return prev;
      const updated = [...prev];
      updated[activeIdx] = { ...updated[activeIdx], status: "done" };
      if (activeIdx + 1 < updated.length) {
        updated[activeIdx + 1] = { ...updated[activeIdx + 1], status: "active" };
        // Auto-navigate for in-app steps
        const nextStep = updated[activeIdx + 1];
        if (nextStep.route && guidanceContext?.target_type === "in_app") {
          navigate(nextStep.route);
        }
        // Highlight the next step's target
        setTimeout(() => highlightActiveStep(updated), 600);
      } else {
        setHighlightTargets([]);
        toast.success("Walkthrough complete! 🎉");
      }
      return updated;
    });
  }, [guidanceContext, navigate, highlightActiveStep]);

  // Handle highlight click — advance the guidance step
  const handleHighlightClick = useCallback((_target: HighlightTarget) => {
    advanceStep();
  }, [advanceStep]);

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

  // Gather current page context for AI
  const getPageContext = useCallback(() => {
    const navLinks = Array.from(document.querySelectorAll("nav a, nav button, header a"))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const buttons = Array.from(document.querySelectorAll("button, a[class*='btn']"))
      .map((el) => el.textContent?.trim())
      .filter((t) => t && t.length < 50);
    return {
      title: document.title,
      url: window.location.href,
      navLinks: navLinks.slice(0, 10),
      buttons: buttons.slice(0, 10),
    };
  }, []);

  // Call AI chat backend
  const callAIChat = useCallback(async (allMessages: ChatMessage[]): Promise<{ content: string; highlights: ChatMessage["highlights"]; guidanceOffer?: GuidanceOffer | null; intentOptions?: IntentOption[] | null }> => {
    try {
      // Build guidance state if active
      const activeStep = steps.find(s => s.status === "active");
      const guidancePayload = steps.length > 0 ? {
        goal: steps[0]?.instruction || "",
        currentStepIndex: steps.findIndex(s => s.status === "active"),
        totalSteps: steps.length,
        currentInstruction: activeStep?.instruction || "",
        targetType: guidanceContext?.target_type || "in_app",
        externalDomain: guidanceContext?.external_domain || null,
      } : null;

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          pageContext: getPageContext(),
          guidanceState: guidancePayload,
        },
      });

      // Handle structured error responses
      if (error) {
        const errBody = typeof error === 'object' && error !== null ? error : {};
        if ((errBody as any).status === 402 || (data as any)?.error === 'credits_exhausted') {
          toast.error("AI credits exhausted. Please contact support to continue.", { duration: 8000 });
          return { content: "⚠️ AI credits exhausted. Please add credits to your workspace to continue using Glass AI.", highlights: [] };
        }
        if ((errBody as any).status === 429 || (data as any)?.error === 'rate_limit') {
          toast.warning("Rate limit hit — please wait a moment and try again.");
          return { content: "⏳ Rate limit reached. Please wait a few seconds and try again.", highlights: [] };
        }
        throw error;
      }

      // Check for error in data body (supabase.functions.invoke may put non-2xx responses in data)
      if (data?.error === 'credits_exhausted') {
        toast.error("AI credits exhausted. Add credits in your workspace settings.", { duration: 8000 });
        return { content: "⚠️ AI credits exhausted. Please add credits to continue.", highlights: [] };
      }
      if (data?.error === 'rate_limit') {
        toast.warning("Rate limit hit — wait a moment.");
        return { content: "⏳ Rate limit reached. Please wait and try again.", highlights: [] };
      }

      return {
        content: data.content || "I'm not sure how to help with that.",
        highlights: data.highlights || [],
        guidanceOffer: data.guidanceOffer || null,
        intentOptions: data.intentOptions || null,
      };
    } catch (err) {
      console.warn("AI chat error, falling back to local:", err);
      const lastUserMsg = allMessages.filter(m => m.role === "user").pop();
      const result = generatePageAwareResponse(lastUserMsg?.content || "");
      return { content: result.content, highlights: result.highlights || [], guidanceOffer: null, intentOptions: null };
    }
  }, [getPageContext, steps, guidanceContext]);

  // Handle initial query — auto-send it
  const initialQuerySentRef = useRef("");
  useEffect(() => {
    if (initialQuery && isOpen && initialQuery !== initialQuerySentRef.current) {
      initialQuerySentRef.current = initialQuery;
      setQuery("");

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: initialQuery.trim(),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      (async () => {
        try {
          const result = await callAIChat([userMessage]);
          const assistantMsg: ChatMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: result.content,
            timestamp: new Date(),
            highlights: result.highlights,
            guidanceOffer: result.guidanceOffer,
            intentOptions: result.intentOptions,
          };
          setMessages((prev) => [...prev, assistantMsg]);
          // Auto-show highlights from initial query
          if (result.highlights && result.highlights.length > 0) {
            setTimeout(() => {
              const found = findPageElements(result.highlights!);
              setHighlightTargets(found);
            }, 300);
          }
        } catch {
          setMessages((prev) => [...prev, {
            id: crypto.randomUUID(),
            role: "assistant",
            content: `I can help with "${initialQuery}". What would you like to know?`,
            timestamp: new Date(),
          }]);
        } finally {
          setIsLoading(false);
        }
      })();
    }
  }, [initialQuery, isOpen, callAIChat]);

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

  // Show highlights for a message — try extension first, fall back to React overlay
  const showHighlights = useCallback(async (msg: ChatMessage) => {
    if (!msg.highlights || msg.highlights.length === 0) return;

    // If running as extension, send to content script
    if (isChromeExtension()) {
      try {
        await showHighlightsViaExtension(msg.highlights);
        return;
      } catch {
        // Fall through to React highlights
      }
    }

    // React fallback for web app pages
    const found = findPageElements(msg.highlights);
    setHighlightTargets(found);
  }, []);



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

    // Clear any existing highlights
    setHighlightTargets([]);
    if (isChromeExtension()) {
      clearHighlightsViaExtension().catch(() => {});
    }

    try {
      const allMessages = [...messages, userMessage];
      const result = await callAIChat(allMessages);

      // Merge AI-returned highlights with local fallback highlights
      let highlights = result.highlights || [];
      if (highlights.length === 0) {
        try {
          const localResult = generatePageAwareResponse(currentQuery);
          highlights = localResult.highlights || [];
        } catch { /* no highlights */ }
      }

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: result.content,
        timestamp: new Date(),
        highlights,
        guidanceOffer: result.guidanceOffer,
        intentOptions: result.intentOptions,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Auto-show highlights
      if (highlights && highlights.length > 0) {
        setTimeout(() => {
          if (isChromeExtension()) {
            showHighlightsViaExtension(highlights!).catch(() => {
              const found = findPageElements(highlights!);
              setHighlightTargets(found);
            });
          } else {
            const found = findPageElements(highlights!);
            setHighlightTargets(found);
          }
        }, 300);
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `Sorry, I had trouble processing that. Could you try rephrasing?`,
        timestamp: new Date(),
      }]);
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
    <>
      {/* Visual highlights overlay */}
      {highlightTargets.length > 0 && (
        <PageHighlights
          targets={highlightTargets}
          onDismiss={() => setHighlightTargets([])}
          onTargetClick={steps.length > 0 ? handleHighlightClick : undefined}
        />
      )}

      <div
        ref={panelRef}
        data-glass-panel="true"
        className={cn(
          "fixed z-[10002] flex flex-col rounded-xl border border-border bg-card shadow-2xl overflow-hidden",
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
              Glass AI
            </span>
            <span className="text-[10px] text-primary font-medium">Ready</span>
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
                            Hey! I'm Glass AI — your Universal Task Engine.
                          </p>
                          <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">
                            Ask me anything or tell me what you're trying to do
                            on this page. 🚀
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
                          {msg.role === "assistant" ? (
                            <div className="space-y-1">
                              <div className="prose prose-sm prose-invert max-w-none [&_p]:mb-2 [&_p:last-child]:mb-0">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                              </div>
                                {msg.highlights && msg.highlights.length > 0 && (
                                <button
                                  onClick={() => showHighlights(msg)}
                                  className="flex items-center gap-2 mt-3 w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                                >
                                  <Eye className="w-4 h-4" />
                                  Show me on page
                                  <span className="ml-auto text-[10px] opacity-80 bg-primary-foreground/20 px-1.5 py-0.5 rounded-full">{msg.highlights.length} spot{msg.highlights.length > 1 ? 's' : ''}</span>
                                </button>
                              )}
                              <GuideMeButton
                                content={msg.content}
                                onStartGuidance={(guidanceSteps) => {
                                  const activeSteps: Step[] = guidanceSteps.map((s, i) => ({
                                    instruction: s.instruction,
                                    selector: s.selector,
                                    targetText: s.targetText,
                                    status: i === 0 ? "active" as const : "pending" as const,
                                  }));
                                  setSteps(activeSteps);
                                  setActiveTab("guidance");
                                  toast.success("Visual walkthrough started!");
                                }}
                              />
                              {/* Visual Guidance Offer Card */}
                              {msg.guidanceOffer && (
                                <div className="mt-3 rounded-lg border border-primary/30 bg-gradient-to-r from-primary/10 to-accent/10 overflow-hidden">
                                  <div className="px-3 py-2.5">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-2">
                                      <Compass className="w-4 h-4" />
                                      <span>🧭 {msg.guidanceOffer.walkthrough_title}</span>
                                    </div>
                                    {/* Show steps inline */}
                                    <div className="space-y-1.5 mb-2.5">
                                      {msg.guidanceOffer.steps.map((step, idx) => (
                                        <div key={idx} className="flex items-start gap-2 text-[11px] text-foreground/90">
                                          <span className="flex-shrink-0 w-4 h-4 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center mt-0.5">{idx + 1}</span>
                                          <span>{step.instruction}</span>
                                        </div>
                                      ))}
                                    </div>
                                    {/* Memory prefill indicator */}
                                    {msg.guidanceOffer.prefill_fields && msg.guidanceOffer.prefill_fields.length > 0 && (
                                      <div className="mb-2.5 rounded-md bg-accent/30 border border-accent/40 px-2.5 py-1.5">
                                        <p className="text-[10px] font-semibold text-accent-foreground flex items-center gap-1 mb-1">
                                          <span>🧠</span> I remember your info — I can prefill:
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                          {msg.guidanceOffer.prefill_fields.map((f, i) => (
                                            <span key={i} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/60 text-[9px] text-foreground font-medium">
                                              {f.field_name.replace(/_/g, ' ')} <span className="text-muted-foreground">({f.remembered_value})</span>
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                    {/* Action buttons */}
                                    {msg.guidanceOffer.target_type === "in_app" ? (
                                      <button
                                        onClick={() => {
                                          const activeSteps: Step[] = msg.guidanceOffer!.steps.map((s, i) => ({
                                            instruction: s.instruction,
                                            selector: undefined,
                                            targetText: s.target_text,
                                            route: s.route,
                                            status: i === 0 ? "active" as const : "pending" as const,
                                          }));
                                          setSteps(activeSteps);
                                          setGuidanceContext({ target_type: "in_app" });
                                          setActiveTab("guidance");
                                          // Navigate to first step's route
                                          if (msg.guidanceOffer!.steps[0]?.route) {
                                            navigate(msg.guidanceOffer!.steps[0].route!);
                                          }
                                          // Auto-highlight the first step target
                                          highlightActiveStep(activeSteps);
                                          toast.success("Follow the highlights!");
                                        }}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[11px] font-semibold hover:bg-primary/90 transition-colors"
                                      >
                                        <Compass className="w-3 h-3" />
                                        Let's get started
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => {
                                          const domain = msg.guidanceOffer!.external_domain || "";
                                          const url = domain.startsWith("http") ? domain : `https://${domain}`;
                                          const activeSteps: Step[] = msg.guidanceOffer!.steps.map((s, i) => ({
                                            instruction: s.instruction,
                                            selector: undefined,
                                            targetText: s.target_text,
                                            route: s.route,
                                            status: i === 0 ? "active" as const : "pending" as const,
                                          }));
                                          setSteps(activeSteps);
                                          setGuidanceContext({ target_type: "external", external_domain: domain });
                                          setActiveTab("guidance");
                                          // If extension is installed, it will highlight on the external page
                                          if (isChromeExtension()) {
                                            window.open(url, "_blank");
                                            highlightActiveStep(activeSteps);
                                            toast.success(`Opened ${domain} — Glass Layer will highlight what to click!`);
                                          } else {
                                            window.open(url, "_blank");
                                            toast.success(`Opened ${domain} — follow the steps here!`);
                                          }
                                        }}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-[11px] font-semibold hover:bg-primary/90 transition-colors"
                                      >
                                        <Compass className="w-3 h-3" />
                                        {isChromeExtension()
                                          ? `Open ${msg.guidanceOffer.external_domain} — I'll highlight the way`
                                          : `Open ${msg.guidanceOffer.external_domain} & guide me`}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                              {/* Intent Options — smart alternatives */}
                              {msg.intentOptions && msg.intentOptions.length > 0 && (
                                <div className="mt-3 space-y-1.5">
                                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Or I can:</p>
                                  {msg.intentOptions.map((opt, idx) => (
                                    <button
                                      key={idx}
                                      onClick={() => {
                                        const userMsg: ChatMessage = {
                                          id: crypto.randomUUID(),
                                          role: "user",
                                          content: opt.followup_prompt,
                                          timestamp: new Date(),
                                        };
                                        setMessages(prev => [...prev, userMsg]);
                                        setIsLoading(true);
                                        callAIChat([...messages, userMsg]).then(result => {
                                          setMessages(prev => [...prev, {
                                            id: crypto.randomUUID(),
                                            role: "assistant",
                                            content: result.content,
                                            timestamp: new Date(),
                                            highlights: result.highlights,
                                            guidanceOffer: result.guidanceOffer,
                                            intentOptions: result.intentOptions,
                                          }]);
                                        }).finally(() => setIsLoading(false));
                                      }}
                                      className="flex items-center gap-2 w-full px-3 py-2 rounded-lg border border-border/50 bg-card/60 hover:bg-primary/10 hover:border-primary/30 text-left transition-all group"
                                    >
                                      <span className="text-base flex-shrink-0">{opt.icon}</span>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">{opt.label}</p>
                                        <p className="text-[10px] text-muted-foreground truncate">{opt.description}</p>
                                      </div>
                                      <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            msg.content
                          )}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-secondary/60 border border-border/50 rounded-lg px-3 py-2 flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span className="text-xs text-muted-foreground">Analyzing page…</span>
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
                      {/* Context header */}
                      {guidanceContext?.external_domain && (
                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent/10 border border-accent/20 text-[11px] text-muted-foreground">
                          <Compass className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                          <span>Guiding you on <strong className="text-foreground">{guidanceContext.external_domain}</strong></span>
                        </div>
                      )}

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

                      {/* Steps — active step is clickable */}
                      <div className="space-y-2">
                        {steps.map((step, i) => (
                          <div
                            key={i}
                            onClick={() => step.status === "active" && advanceStep()}
                            className={cn(
                              "flex items-center gap-3 p-3 rounded-lg transition-all",
                              step.status === "active"
                                ? "bg-primary/10 border border-primary/30 cursor-pointer hover:bg-primary/20"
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
                                "text-sm flex-1",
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
                              <span className="text-[10px] text-primary font-medium whitespace-nowrap">
                                ✓ Done
                              </span>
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
              <div className="flex gap-2 items-center">
                <label
                  className="p-2 rounded-lg bg-secondary/60 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors cursor-pointer shrink-0"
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
                        if (file.type.startsWith("image/")) {
                          setQuery((prev) => (prev ? `${prev}\n[Attached image: ${file.name}]` : `[Attached image: ${file.name}]`));
                        } else {
                          const reader = new FileReader();
                          reader.onload = () => {
                            const content = reader.result as string;
                            const prefix = `[Attached file: ${file.name}]\n\`\`\`\n${content.slice(0, 4000)}\n\`\`\``;
                            setQuery((prev) => (prev ? `${prev}\n${prefix}` : prefix));
                          };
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
                  placeholder="Ask anything or describe your task..."
                  className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                  disabled={isLoading}
                />
                <VoiceInputButton
                  onTranscript={(text) => { setQuery(text); setTimeout(() => handleSend(), 100); }}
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
    </>
  );
}
