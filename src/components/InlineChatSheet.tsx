import { useState, useRef, useCallback, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Send,
  Sparkles,
  Loader2,
  MessageSquare,
  CheckCircle2,
  ArrowRight,
  Eye,
  Download,
  ExternalLink,
  Copy,
  Paperclip,
} from "lucide-react";
import VoiceInputButton from "@/components/VoiceInputButton";
import { useNavigate } from "react-router-dom";
import { endSession, isChromeExtension, showHighlightsViaExtension, clearHighlightsViaExtension } from "@/lib/extension-bridge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { marked } from "marked";
import PageHighlights, { findPageElements, type HighlightTarget } from "./PageHighlights";
import PlanPreview, { type PreviewStep } from "./coaching/PlanPreview";
import TaskPlanCard, { type TaskPlan } from "./agent/TaskPlanCard";
import AgentPhaseIndicator, { type AgentPhase } from "./agent/AgentPhaseIndicator";
import { useAgentRun } from "@/hooks/useAgentRun";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

interface DocumentAction {
  document_id: string;
  title: string;
  path: string;
  action: "download_pdf" | "view" | "copy";
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  highlights?: Array<{ text?: string; selector?: string; label: string; description?: string }>;
  plan?: TaskPlan;
  documentAction?: DocumentAction;
}

interface Step {
  instruction: string;
  status: "pending" | "active" | "done";
  selector?: string;
  targetText?: string;
}

interface InlineChatSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
  /** When true, treat the initial query as a task goal and show plan-first flow */
  taskMode?: boolean;
}

type GuidancePhase = "idle" | "researching" | "preview" | "active";

export default function InlineChatSheet({ isOpen, onClose, initialQuery = "", taskMode = false }: InlineChatSheetProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [activeTab, setActiveTab] = useState<"chat" | "guidance">("chat");
  const [highlightTargets, setHighlightTargets] = useState<HighlightTarget[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);

  // Plan Preview state (guidance tab)
  const [guidancePhase, setGuidancePhase] = useState<GuidancePhase>("idle");
  const [previewSteps, setPreviewSteps] = useState<PreviewStep[]>([]);
  const [previewMessage, setPreviewMessage] = useState("");
  const [previewFeasible, setPreviewFeasible] = useState(true);
  const [previewGoal, setPreviewGoal] = useState("");
  const [isParsing, setIsParsing] = useState(false);

  // Task co-creation state
  const [agentPhase, setAgentPhase] = useState<AgentPhase>("idle");
  const [activePlan, setActivePlan] = useState<TaskPlan | null>(null);
  const [isExecutingPlan, setIsExecutingPlan] = useState(false);
  const { startRun } = useAgentRun();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const getPageContext = useCallback(() => {
    const navLinks = Array.from(document.querySelectorAll("nav a, nav button, header a"))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const buttons = Array.from(document.querySelectorAll("button, a[class*='btn']"))
      .map((el) => el.textContent?.trim())
      .filter((t) => t && t.length < 50);
    return { title: document.title, url: window.location.href, navLinks: navLinks.slice(0, 10), buttons: buttons.slice(0, 10) };
  }, []);

  const callAIChat = useCallback(async (allMessages: ChatMessage[]): Promise<{ content: string; highlights: ChatMessage["highlights"]; documentAction?: DocumentAction | null }> => {
    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          pageContext: getPageContext(),
        },
      });

      if (error) {
        const errBody = typeof error === 'object' && error !== null ? error : {};
        if ((errBody as any).status === 402 || (data as any)?.error === 'credits_exhausted') {
          toast.error("AI credits exhausted. Add credits in your Lovable workspace settings to continue.", { duration: 8000 });
          return { content: "⚠️ AI credits exhausted. Please add credits to your workspace to continue using Glass AI.", highlights: [] };
        }
        if ((errBody as any).status === 429 || (data as any)?.error === 'rate_limit') {
          toast.warning("Rate limit hit — please wait a moment and try again.");
          return { content: "⏳ Rate limit reached. Please wait a few seconds and try again.", highlights: [] };
        }
        throw error;
      }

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
        documentAction: data.documentAction || null,
      };
    } catch (err) {
      console.warn("AI chat error:", err);
      return { content: "Sorry, I had trouble processing that. Could you try rephrasing?", highlights: [] };
    }
  }, [getPageContext]);

  // ── Task plan generation ──
  const generateTaskPlan = useCallback(async (goal: string): Promise<TaskPlan> => {
    try {
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: { mode: "coach", goal },
      });
      if (error) throw error;

      const rawSteps = data?.steps || data?.plan?.steps || [];
      const skillSet = new Set<string>();
      const planSteps: TaskPlan["steps"] = rawSteps.map((s: any) => {
        const skill = s.skill || inferSkill(s.instruction || s.description || "");
        skillSet.add(skill);
        return {
          action: s.instruction || s.description || "Step",
          skill,
          description: s.expectedOutcome || "",
          riskLevel: s.confidence >= 90 ? "low" as const : s.confidence >= 70 ? "medium" as const : "high" as const,
          expectedOutcome: s.expectedOutcome,
        };
      });

      return {
        title: goal.length > 60 ? goal.slice(0, 57) + "…" : goal,
        summary: data?.message || data?.plan?.notes || `I'll execute ${planSteps.length} steps to accomplish this task. Review the plan below and approve when ready.`,
        steps: planSteps,
        skills: Array.from(skillSet),
        estimatedTime: `~${Math.max(1, planSteps.length * 2)} min`,
        requiresConsent: true,
      };
    } catch {
      return {
        title: goal,
        summary: "I'll work on this task step by step. Approve to get started.",
        steps: [{ action: goal, skill: "analysis", description: "Analyze and execute the request", riskLevel: "low" }],
        skills: ["analysis"],
        estimatedTime: "~2 min",
        requiresConsent: true,
      };
    }
  }, []);

  // Infer a skill name from step description
  const inferSkill = (text: string): string => {
    const t = text.toLowerCase();
    if (t.includes("email") || t.includes("send")) return "email_send";
    if (t.includes("scrape") || t.includes("browse") || t.includes("visit")) return "web_scrape";
    if (t.includes("search") || t.includes("find") || t.includes("research")) return "research";
    if (t.includes("analyze") || t.includes("review") || t.includes("evaluate")) return "analysis";
    if (t.includes("post") || t.includes("linkedin") || t.includes("social")) return "social_post";
    if (t.includes("call") || t.includes("voice")) return "voice_call";
    if (t.includes("document") || t.includes("write") || t.includes("draft")) return "document";
    return "analysis";
  };

  // ── Handle task plan approval ──
  const handleApprovePlan = useCallback(async () => {
    if (!activePlan) return;
    setIsExecutingPlan(true);
    setAgentPhase("building");

    // Add a building message
    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "🔨 Building your skill and preparing execution environment…",
      timestamp: new Date(),
    }]);

    try {
      await startRun(activePlan.title);
      setAgentPhase("executing");
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "✅ Agent launched! I'll execute each step with your consent. You can monitor progress on the **Agent** page or stay here.\n\nWhat else can I help with?",
        timestamp: new Date(),
      }]);
      setTimeout(() => setAgentPhase("complete"), 2000);
    } catch (e: any) {
      setAgentPhase("error");
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(),
        role: "assistant",
        content: `❌ Failed to start: ${e.message || "Unknown error"}. Would you like to try again?`,
        timestamp: new Date(),
      }]);
    } finally {
      setIsExecutingPlan(false);
      setActivePlan(null);
    }
  }, [activePlan, startRun]);

  const handleEditPlan = useCallback(() => {
    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "Sure! Tell me what you'd like to change — add steps, remove steps, or adjust the approach. I'll update the plan.",
      timestamp: new Date(),
    }]);
    setActivePlan(null);
    setAgentPhase("idle");
  }, []);

  const handleCancelPlan = useCallback(() => {
    setActivePlan(null);
    setAgentPhase("idle");
    setMessages(prev => [...prev, {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "No problem — plan cancelled. What would you like to do instead?",
      timestamp: new Date(),
    }]);
  }, []);

  // Auto-send initial query (with task mode support)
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

      if (taskMode) {
        // Task co-creation: generate a plan instead of plain chat
        setAgentPhase("planning");
        setIsLoading(true);
        (async () => {
          try {
            const plan = await generateTaskPlan(initialQuery.trim());
            setActivePlan(plan);
            setAgentPhase("idle");
            setMessages(prev => [...prev, {
              id: crypto.randomUUID(),
              role: "assistant",
              content: "",
              timestamp: new Date(),
              plan,
            }]);
          } catch {
            setAgentPhase("error");
            setMessages(prev => [...prev, {
              id: crypto.randomUUID(),
              role: "assistant",
              content: "I had trouble creating a plan. Could you rephrase your goal?",
              timestamp: new Date(),
            }]);
          } finally {
            setIsLoading(false);
          }
        })();
      } else {
        // Regular chat
        setIsLoading(true);
        (async () => {
          try {
            const result = await callAIChat([userMessage]);
            setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: result.content, timestamp: new Date(), highlights: result.highlights, documentAction: result.documentAction || undefined }]);
            if (result.highlights && result.highlights.length > 0) {
              setTimeout(() => {
                const found = findPageElements(result.highlights!);
                setHighlightTargets(found);
              }, 300);
            }
          } catch {
            setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: `I can help with "${initialQuery}". What would you like to know?`, timestamp: new Date() }]);
          } finally {
            setIsLoading(false);
          }
        })();
      }
    }
  }, [initialQuery, isOpen, callAIChat, taskMode, generateTaskPlan]);

  const showHighlights = useCallback(async (msg: ChatMessage) => {
    if (!msg.highlights || msg.highlights.length === 0) return;
    if (isChromeExtension()) {
      try { await showHighlightsViaExtension(msg.highlights); return; } catch {}
    }
    const found = findPageElements(msg.highlights);
    setHighlightTargets(found);
  }, []);

  const handleSend = async () => {
    if (!query.trim() || isLoading) return;
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", content: query.trim(), timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    const currentQuery = query.trim();
    setQuery("");
    setIsLoading(true);
    setHighlightTargets([]);
    if (isChromeExtension()) clearHighlightsViaExtension().catch(() => {});

    try {
      const allMessages = [...messages, userMessage];
      const result = await callAIChat(allMessages);
      const assistantMsg: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: result.content, timestamp: new Date(), highlights: result.highlights, documentAction: result.documentAction || undefined };
      setMessages((prev) => [...prev, assistantMsg]);
      // Auto-show highlights
      if (result.highlights && result.highlights.length > 0) {
        setTimeout(() => {
          if (isChromeExtension()) {
            showHighlightsViaExtension(result.highlights!).catch(() => {
              const found = findPageElements(result.highlights!);
              setHighlightTargets(found);
            });
          } else {
            const found = findPageElements(result.highlights!);
            setHighlightTargets(found);
          }
        }, 300);
      }
    } catch {
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: "Sorry, I had trouble processing that. Could you try rephrasing?", timestamp: new Date() }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Guidance: start research
  const handleStartGuidance = async () => {
    if (!query.trim()) return;
    setPreviewGoal(query.trim());
    setGuidancePhase("researching");
    setActiveTab("guidance");

    try {
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: { mode: "coach", goal: query.trim() },
      });
      if (error) throw error;

      const rawSteps = data?.steps || data?.plan?.steps || [];
      const mapped: PreviewStep[] = rawSteps.map((s: any) => ({
        instruction: s.instruction || s.description,
        selector: s.targetSelector || s.selector,
        targetText: s.targetText,
        confidence: s.confidence,
        expectedOutcome: s.expectedOutcome,
      }));

      setPreviewSteps(mapped);
      setPreviewMessage(data?.message || data?.plan?.notes || "");
      setPreviewFeasible(data?.canAchieve ?? data?.plan?.feasible ?? true);
      setGuidancePhase("preview");
      setQuery("");
    } catch (err: any) {
      toast.error(err.message || "Failed to research steps");
      setGuidancePhase("idle");
    }
  };

  // Guidance: confirm and start walkthrough
  const handleConfirmWalkthrough = useCallback((confirmed: PreviewStep[]) => {
    const activeSteps: Step[] = confirmed.map((s, i) => ({
      instruction: s.instruction,
      selector: s.selector,
      targetText: s.targetText,
      status: i === 0 ? "active" : "pending",
    }));
    setSteps(activeSteps);
    setGuidancePhase("active");
    toast.success("Walkthrough started!");
  }, []);

  // Guidance: parse custom pasted steps
  const handlePasteCustomSteps = useCallback(async (text: string) => {
    setIsParsing(true);
    try {
      const { data, error } = await supabase.functions.invoke("plan-steps", {
        body: { mode: "parse", customText: text, goal: previewGoal },
      });
      if (error) throw error;

      const rawSteps = data?.steps || [];
      const mapped: PreviewStep[] = rawSteps.map((s: any) => ({
        instruction: s.instruction || s.description,
        selector: s.selector,
        targetText: s.targetText,
        confidence: s.confidence,
        expectedOutcome: s.expectedOutcome,
      }));

      setPreviewSteps(mapped);
      setPreviewMessage(data?.message || "Steps parsed from your instructions.");
      setPreviewFeasible(data?.canAchieve ?? true);
      toast.success("Steps parsed!");
    } catch (err: any) {
      toast.error(err.message || "Failed to parse steps");
    } finally {
      setIsParsing(false);
    }
  }, [previewGoal]);

  const handleEndSession = async () => {
    await endSession();
    setSteps([]);
    setGuidancePhase("idle");
    setPreviewSteps([]);
    setActiveTab("chat");
    toast.info("Session ended");
  };

  const handleCancelPreview = () => {
    setGuidancePhase("idle");
    setPreviewSteps([]);
    setPreviewMessage("");
  };

  const progress = steps.length ? (steps.filter((s) => s.status === "done").length / steps.length) * 100 : 0;

  return (
    <>
      {highlightTargets.length > 0 && (
        <PageHighlights targets={highlightTargets} onDismiss={() => setHighlightTargets([])} />
      )}

      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col gap-0">
          <SheetHeader className="px-4 pt-4 pb-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <SheetTitle className="text-base">{taskMode ? "Task Co-Creator" : "Glass AI"}</SheetTitle>
                <SheetDescription className="text-xs">{taskMode ? "Plan → Build → Execute" : "Your in-app assistant"}</SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Agent phase indicator */}
          <AgentPhaseIndicator phase={agentPhase} />

          {/* Tabs */}
          <div className="flex items-center border-b border-border shrink-0 px-2">
            <button
              onClick={() => setActiveTab("chat")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors border-b-2",
                activeTab === "chat" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Chat
            </button>
            <button
              onClick={() => setActiveTab("guidance")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors border-b-2",
                activeTab === "guidance" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Guidance
              {(steps.length > 0 || guidancePhase === "preview") && (
                <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full bg-primary/20 text-primary">
                  {guidancePhase === "preview" ? "Preview" : steps.length}
                </span>
              )}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {activeTab === "chat" ? (
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12 gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Hey! I'm Glass AI</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">
                          Ask me anything about this page or what you're trying to do. 🚀
                        </p>
                      </div>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                      {msg.plan ? (
                        <div className="w-full">
                          <TaskPlanCard
                            plan={msg.plan}
                            onApprove={handleApprovePlan}
                            onEdit={handleEditPlan}
                            onCancel={handleCancelPlan}
                            isExecuting={isExecutingPlan}
                          />
                        </div>
                      ) : (
                        <div className={cn(
                          "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                          msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary/60 text-foreground border border-border/50"
                        )}>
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
                              {msg.documentAction && (
                                <button
                                  onClick={async () => {
                                    const da = msg.documentAction!;
                                    if (da.action === "view") {
                                      window.open(da.path, "_blank");
                                    } else if (da.action === "copy") {
                                      const res = await fetch(da.path);
                                      const md = await res.text();
                                      await navigator.clipboard.writeText(md);
                                      toast.success(`${da.title} copied to clipboard`);
                                    } else {
                                      // download_pdf — direct download as HTML
                                      toast.info(`Generating PDF for ${da.title}...`);
                                      const res = await fetch(da.path);
                                      const md = await res.text();
                                      const htmlContent = await marked.parse(md);
                                      const pdfCss = [
                                        '@page{margin:.75in;size:letter}',
                                        'body{font-family:Georgia,serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}',
                                        'h1{font-size:22pt;font-weight:700;border-bottom:2px solid #7c3aed;padding-bottom:8px}',
                                        'h2{font-size:16pt;color:#4c1d95;margin-top:28px}',
                                        'h3{font-size:13pt;margin-top:20px}',
                                        'table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}',
                                        'th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}',
                                        'th{background:#f3f0ff;color:#4c1d95}',
                                        'tr:nth-child(even){background:#faf9ff}',
                                        'code{background:#f3f4f6;padding:1px 4px;border-radius:3px}',
                                        'pre{background:#f3f4f6;padding:12px;border-radius:6px;font-size:9pt}',
                                        'blockquote{border-left:3px solid #7c3aed;padding:8px 16px;color:#4c1d95;background:#f5f3ff}',
                                        'ul,ol{padding-left:24px}',
                                        'li{margin:4px 0}',
                                        'hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}',
                                        'a{color:#7c3aed}',
                                        '.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}',
                                      ].join('');
                                      const fullHtml = [
                                        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>',
                                        da.title,
                                        '</title><style>',
                                        pdfCss,
                                        '</style></head><body>',
                                        htmlContent,
                                        '<div class="footer">Generated by Glass AI \u2014 glassai.dev</div></body></html>',
                                      ].join('');
                                      const fullHtml = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + da.title + '</title><style>@page{margin:.75in;size:letter}body{font-family:Georgia,serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}h1{font-size:22pt;font-weight:700;border-bottom:2px solid #7c3aed;padding-bottom:8px}h2{font-size:16pt;color:#4c1d95;margin-top:28px}h3{font-size:13pt;margin-top:20px}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}th{background:#f3f0ff;color:#4c1d95}tr:nth-child(even){background:#faf9ff}code{background:#f3f4f6;padding:1px 4px;border-radius:3px}pre{background:#f3f4f6;padding:12px;border-radius:6px;font-size:9pt}blockquote{border-left:3px solid #7c3aed;padding:8px 16px;color:#4c1d95;background:#f5f3ff}ul,ol{padding-left:24px}li{margin:4px 0}hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}a{color:#7c3aed}.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}</style><script>window.onload=function(){window.print()}<\/script></head><body>' + htmlContent + '<div class="footer">Generated by Glass AI — glassai.dev</div></body></html>';body{font-family:Georgia,serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}h1{font-size:22pt;font-weight:700;border-bottom:2px solid #7c3aed;padding-bottom:8px}h2{font-size:16pt;color:#4c1d95;margin-top:28px}h3{font-size:13pt;margin-top:20px}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}th{background:#f3f0ff;color:#4c1d95}tr:nth-child(even){background:#faf9ff}code{background:#f3f4f6;padding:1px 4px;border-radius:3px}pre{background:#f3f4f6;padding:12px;border-radius:6px;font-size:9pt}blockquote{border-left:3px solid #7c3aed;padding:8px 16px;color:#4c1d95;background:#f5f3ff}ul,ol{padding-left:24px}li{margin:4px 0}hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}a{color:#7c3aed}.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}</style><script>window.onload=function(){window.print()}<\/script></head><body>${htmlContent}<div class="footer">Generated by Glass AI — glassai.dev</div></body></html>`;{margin:.75in;size:letter}body{font-family:Georgia,serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}h1{font-size:22pt;font-weight:700;border-bottom:2px solid #7c3aed;padding-bottom:8px}h2{font-size:16pt;color:#4c1d95;margin-top:28px}h3{font-size:13pt;margin-top:20px}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}th{background:#f3f0ff;color:#4c1d95}tr:nth-child(even){background:#faf9ff}code{background:#f3f4f6;padding:1px 4px;border-radius:3px}pre{background:#f3f4f6;padding:12px;border-radius:6px;font-size:9pt}blockquote{border-left:3px solid #7c3aed;padding:8px 16px;color:#4c1d95;background:#f5f3ff}ul,ol{padding-left:24px}li{margin:4px 0}hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}a{color:#7c3aed}.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}</style><script>window.onload=function(){window.print()}<\/script></head><body>${htmlContent}<div class="footer">Generated by Glass AI — glassai.dev</div></body></html>`;@page{margin:.75in;size:letter}body{font-family:Georgia,serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}h1{font-size:22pt;font-weight:700;border-bottom:2px solid #7c3aed;padding-bottom:8px}h2{font-size:16pt;color:#4c1d95;margin-top:28px}h3{font-size:13pt;margin-top:20px}table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}th{background:#f3f0ff;color:#4c1d95}tr:nth-child(even){background:#faf9ff}code{background:#f3f4f6;padding:1px 4px;border-radius:3px}pre{background:#f3f4f6;padding:12px;border-radius:6px;font-size:9pt}blockquote{border-left:3px solid #7c3aed;padding:8px 16px;color:#4c1d95;background:#f5f3ff}ul,ol{padding-left:24px}li{margin:4px 0}hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}a{color:#7c3aed}.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}</style><script>window.onload=function(){window.print()}<\/script></head><body>${htmlContent}<div class="footer">Generated by Glass AI — glassai.dev</div></body></html>`;</div></body></html>`;
                                      const slug = da.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
                                      const blob = new Blob([fullHtml], { type: "text/html" });
                                      const url = URL.createObjectURL(blob);
                                      const a = document.createElement("a");
                                      a.href = url;
                                      a.download = `${slug}.html`;
                                      document.body.appendChild(a);
                                      a.click();
                                      document.body.removeChild(a);
                                      URL.revokeObjectURL(url);
                                      toast.success(`${da.title} downloaded`);
                                    }
                                  }}
                                  className="flex items-center gap-2 mt-2 w-full px-3 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold hover:bg-accent/80 transition-colors shadow-sm"
                                >
                                  {msg.documentAction.action === "download_pdf" ? <Download className="w-4 h-4" /> : msg.documentAction.action === "copy" ? <Copy className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                                  {msg.documentAction.action === "download_pdf" ? "Download PDF" : msg.documentAction.action === "copy" ? "Copy to Clipboard" : "View Document"}
                                  <span className="ml-auto text-[10px] opacity-80 truncate max-w-[140px]">{msg.documentAction.title}</span>
                                </button>
                              )}
                            </div>
                          ) : (
                            msg.content
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-secondary/60 border border-border/50 rounded-lg px-3 py-2 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-xs text-muted-foreground">Thinking…</span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-3">
                {guidancePhase === "idle" && steps.length === 0 && (
                  <div className="text-center py-8 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                      <Sparkles className="w-6 h-6 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Type a goal below and I'll research the steps, then show you the plan before we begin.
                    </p>
                  </div>
                )}

                {guidancePhase === "researching" && (
                  <div className="text-center py-12 space-y-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
                    <p className="text-sm text-muted-foreground">Researching steps for "{previewGoal}"…</p>
                  </div>
                )}

                {guidancePhase === "preview" && (
                  <PlanPreview
                    goal={previewGoal}
                    steps={previewSteps}
                    message={previewMessage}
                    feasible={previewFeasible}
                    isParsing={isParsing}
                    onConfirm={handleConfirmWalkthrough}
                    onCancel={handleCancelPreview}
                    onPasteCustomSteps={handlePasteCustomSteps}
                  />
                )}

                {guidancePhase === "active" && steps.length > 0 && (
                  <>
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                        <span>Progress</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      {steps.map((step, i) => (
                        <div key={i} className={cn(
                          "flex items-center gap-3 p-3 rounded-lg transition-all",
                          step.status === "active" ? "bg-primary/10 border border-primary/30" : step.status === "done" ? "bg-primary/5" : "bg-secondary/30"
                        )}>
                          <div className="flex-shrink-0">
                            {step.status === "done" ? <CheckCircle2 className="w-4 h-4 text-primary" /> : step.status === "active" ? <div className="w-4 h-4 rounded-full border-2 border-primary animate-pulse" /> : <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />}
                          </div>
                          <span className={cn("text-sm", step.status === "active" ? "text-foreground font-medium" : step.status === "done" ? "text-muted-foreground line-through" : "text-muted-foreground")}>{step.instruction}</span>
                          {step.status === "active" && <ArrowRight className="w-3.5 h-3.5 text-primary ml-auto" />}
                        </div>
                      ))}
                    </div>
                    <button onClick={handleEndSession} className="px-3 py-1.5 rounded-lg bg-destructive/10 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors">End Session</button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Input bar */}
          <div className="border-t border-border p-3 shrink-0">
            {attachedFile && (
              <div className="flex items-center gap-2 mb-2 px-2 py-1.5 rounded-lg bg-secondary/60 border border-border/50 text-xs text-muted-foreground">
                <Paperclip className="w-3 h-3" />
                <span className="truncate flex-1">{attachedFile.name}</span>
                <button onClick={() => setAttachedFile(null)} className="text-muted-foreground hover:text-foreground">✕</button>
              </div>
            )}
            <div className="flex gap-2">
              <label className="px-2 py-2 rounded-lg bg-secondary/60 border border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer transition-colors flex items-center">
                <Paperclip className="w-4 h-4" />
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 20 * 1024 * 1024) {
                        toast.error("File must be under 20MB");
                        return;
                      }
                      setAttachedFile(file);
                    }
                    e.target.value = "";
                  }}
                  disabled={isLoading || guidancePhase === "researching"}
                />
              </label>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  if (activeTab === "guidance" && guidancePhase === "idle") {
                    handleStartGuidance();
                  } else {
                    handleSend();
                  }
                }}
                placeholder={attachedFile ? "Describe what to do with this file..." : activeTab === "guidance" ? "Describe what you want to do…" : "Ask anything..."}
                className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
                disabled={isLoading || guidancePhase === "researching"}
              />
              <VoiceInputButton
                onTranscript={(text) => {
                  setQuery(text);
                  setTimeout(() => {
                    if (activeTab === "guidance" && guidancePhase === "idle") {
                      handleStartGuidance();
                    } else {
                      handleSend();
                    }
                  }, 100);
                }}
                disabled={isLoading || guidancePhase === "researching"}
              />
              <button
                onClick={() => {
                  if (activeTab === "guidance" && guidancePhase === "idle") {
                    handleStartGuidance();
                  } else {
                    handleSend();
                  }
                }}
                disabled={isLoading || guidancePhase === "researching" || (!query.trim() && !attachedFile)}
                className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading || guidancePhase === "researching" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
