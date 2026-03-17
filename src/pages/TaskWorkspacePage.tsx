/**
 * TaskWorkspacePage — Dedicated workspace for running a single task.
 * 
 * Shows the task template (steps, description, capabilities) on the left,
 * and a chat panel on the right for the user to adjust the task before running it.
 * Each suggestion card opens its own isolated workspace session.
 */
import { useState, useRef, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Play, Send, Loader2, CheckCircle2, Pencil,
  Sparkles, ChevronRight, GripVertical, Paperclip, X, FileText,
  Image as ImageIcon, MessageCircle, XCircle, SlidersHorizontal, Zap, Maximize2
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { TASK_LIBRARY as CONSUMER_TASK_LIBRARY, type UnifiedTask as ConsumerTask } from "@/lib/task-library";
import { resolveIcon } from "@/lib/task-icons";
import CoCreationFlow, { CO_CREATION_TEMPLATES, type CoCreationPreview } from "@/components/home/CoCreationFlow";
import TaskWorkspaceWalkthrough, { useTaskWorkspaceWalkthrough } from "@/components/onboarding/TaskWorkspaceWalkthrough";

interface TaskTemplate {
  label: string;
  steps: string[];
  description: string;
  coCreationTemplateId?: string;
}

// Match suggested tasks to library entries
const SUGGESTED_TASK_MAP: Record<string, TaskTemplate> = {
  "See who to reach out to": {
    label: "Reconnect with someone",
    description: "Glass looks at who you haven't talked to recently and suggests people worth reaching out to — with a draft message ready to send.",
    steps: [
      "Review your recent contacts and conversation history",
      "Identify people you haven't connected with in 2+ weeks",
      "Prioritize by relationship strength and recent life events",
      "Draft a personalized message for each person",
      "Send or schedule the messages on your behalf",
    ],
  },
  "Start planning": {
    label: "Plan your week",
    description: "Block time for what matters before the week runs you. Glass helps you identify priorities, allocate time, and build a realistic plan.",
    steps: [
      "Review your calendar for the upcoming week",
      "Identify your top 3 priorities for the week",
      "Block focused time for each priority",
      "Add buffer time for unexpected tasks",
      "Set daily check-in reminders",
    ],
  },
  "Draft replies": {
    label: "Catch up on messages",
    description: "Draft thoughtful replies to people waiting on you. Glass reads the context and writes drafts you can send as-is or tweak.",
    steps: [
      "Scan your inbox for unanswered messages",
      "Prioritize by urgency and relationship",
      "Draft a reply for each message",
      "Review and adjust tone for each draft",
      "Send all approved drafts",
    ],
  },
  "share-something": {
    label: "Share Something",
    description: "Start with a strong structure, refine it in chat, and generate a polished shareable page.",
    steps: [
      "Define what you're sharing and who it is for",
      "Draft the core message and key details",
      "Choose the tone and style for the page",
      "Refine sections with chat-based edits",
      "Generate and publish the final shareable result",
    ],
    coCreationTemplateId: "announcement",
  },
};

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

/**
 * Resolve nested task links like /task-workspace?task=... so legacy prompts still work.
 */
function normalizeTaskAction(rawTaskAction: string): string {
  const trimmed = rawTaskAction.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("/task-workspace?")) {
    const nestedParams = new URLSearchParams(trimmed.split("?")[1] || "");
    return nestedParams.get("taskId") || nestedParams.get("task") || "";
  }

  return trimmed;
}

interface PrelaunchConfig {
  questions: string[];
  requiredLabel: string; // label for the main required field (e.g. "Website URL")
  placeholder: string;
}

function getPrelaunchConfig(label: string): PrelaunchConfig {
  const lower = label.toLowerCase();

  if (lower.includes("audit") || lower.includes("crawl") || lower.includes("seo") || lower.includes("score")) {
    return {
      questions: [
        "What specific areas should we focus on (SEO, accessibility, performance, content)?",
      ],
      requiredLabel: "Website URL to audit",
      placeholder: "https://example.com",
    };
  }

  if (lower.includes("site") || lower.includes("website") || lower.includes("page") || lower.includes("build")) {
    return {
      questions: [
        "Who is the target audience?",
        "Do you have a domain, or should we propose one?",
      ],
      requiredLabel: "Business/brand name and value proposition",
      placeholder: "e.g. Acme Consulting — we help startups scale",
    };
  }

  if (lower.includes("social") || lower.includes("augmentation")) {
    return {
      questions: [
        "What voice/tone should responses match?",
      ],
      requiredLabel: "Which platforms are you focused on?",
      placeholder: "e.g. X, LinkedIn",
    };
  }

  if (lower.includes("outreach") || lower.includes("campaign") || lower.includes("email")) {
    return {
      questions: [
        "What offer or value are you leading with?",
      ],
      requiredLabel: "Who are you trying to reach?",
      placeholder: "e.g. SaaS founders in the healthcare space",
    };
  }

  if (lower.includes("career")) {
    return {
      questions: [],
      requiredLabel: "What role or career direction are you exploring?",
      placeholder: "e.g. Product Manager at an AI company",
    };
  }

  return {
    questions: [
      "Any constraints (tone, audience, timeline, format)?",
    ],
    requiredLabel: "What exact outcome should this task deliver?",
    placeholder: "Describe the end result you want",
  };
}

function getFollowUpSuggestions(currentTask: ConsumerTask | null, label: string): ConsumerTask[] {
  const picks = new Map<string, ConsumerTask>();

  const addById = (id: string) => {
    const match = CONSUMER_TASK_LIBRARY.find((task) => task.id === id);
    if (match && (!currentTask || match.id !== currentTask.id)) {
      picks.set(match.id, match);
    }
  };

  const lower = label.toLowerCase();
  if (lower.includes("site") || lower.includes("website") || lower.includes("page")) {
    addById("influencer-outreach");
    addById("social-augmentation-pro");
    addById("visual-feedback");
  }
  if (lower.includes("event") || lower.includes("invite") || lower.includes("party")) {
    addById("social-augmentation-personal");
    addById("influencer-outreach");
    addById("feedback-capture-pro");
  }
  if (lower.includes("career")) {
    addById("influencer-outreach");
    addById("social-augmentation-pro");
  }

  if (currentTask?.category) {
    CONSUMER_TASK_LIBRARY
      .filter((task) => task.category === currentTask.category && task.id !== currentTask.id)
      .slice(0, 3)
      .forEach((task) => picks.set(task.id, task));
  }

  if (picks.size < 3) {
    CONSUMER_TASK_LIBRARY
      .filter((task) => task.id !== currentTask?.id && (task.popular || task.badge === "popular"))
      .slice(0, 6)
      .forEach((task) => picks.set(task.id, task));
  }

  return Array.from(picks.values()).slice(0, 3);
}

/**
 * Resolve a task from any source:
 * 1. Hardcoded SUGGESTED_TASK_MAP (for suggested-for-you cards)
 * 2. Consumer task library (500+ tasks matched by id, label, or prompt)
 * 3. Falls back to generating a dynamic task from the raw task string
 */
function resolveTask(taskActionRaw: string): { taskData: TaskTemplate | null; consumerTask: ConsumerTask | null } {
  const taskAction = normalizeTaskAction(taskActionRaw);

  // 1. Check hardcoded map first
  const mapped = SUGGESTED_TASK_MAP[taskAction];
  if (mapped) {
    const ct = CONSUMER_TASK_LIBRARY.find(t =>
      t.prompt.toLowerCase().includes(taskAction.toLowerCase()) ||
      t.label.toLowerCase().includes((mapped.label || "").toLowerCase())
    );
    return { taskData: mapped, consumerTask: ct || null };
  }

  // 2. Search consumer task library by id, label (exact), then prompt/label substring
  const byId = CONSUMER_TASK_LIBRARY.find(t => t.id === taskAction);
  const byLabel = !byId ? CONSUMER_TASK_LIBRARY.find(t => t.label === taskAction) : null;
  const byPrompt = !byId && !byLabel
    ? CONSUMER_TASK_LIBRARY.find(t =>
        t.prompt.toLowerCase().includes(taskAction.toLowerCase()) ||
        t.label.toLowerCase().includes(taskAction.toLowerCase())
      )
    : null;
  const consumerMatch = byId || byLabel || byPrompt;

  if (consumerMatch) {
    const autoSteps: string[] = [];
    if (consumerMatch.agentSteps?.steps?.length) {
      consumerMatch.agentSteps.steps.forEach(s => autoSteps.push(s.description));
    } else {
      autoSteps.push(`Understand what you need: ${consumerMatch.prompt}`);
      if (consumerMatch.capabilities) {
        consumerMatch.capabilities.forEach(cap => autoSteps.push(cap));
      }
      autoSteps.push("Review and refine the result together");
      autoSteps.push("Finalize and deliver the completed output");
    }

    return {
      taskData: {
        label: consumerMatch.label,
        description: consumerMatch.description || consumerMatch.prompt,
        steps: autoSteps,
      },
      consumerTask: consumerMatch,
    };
  }

  // 3. Dynamic fallback — create a generic task from the raw string
  if (taskAction.trim().length > 0) {
    return {
      taskData: {
        label: taskAction,
        description: `Glass AI will help you with: ${taskAction}`,
        steps: [
          `Understand your request: "${taskAction}"`,
          "Gather any additional context needed",
          "Research and plan the approach",
          "Execute and produce the result",
          "Review and refine together",
        ],
      },
      consumerTask: null,
    };
  }

  return { taskData: null, consumerTask: null };
}

export default function TaskWorkspacePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const taskAction = searchParams.get("task") || "";
  const creationId = searchParams.get("creation") || "";
  const initialMode = searchParams.get("mode") === "form" ? "form" : "chat";

  // Only resolve from task library if NOT loading a creation from DB
  const resolved = creationId ? { taskData: null, consumerTask: null } : resolveTask(taskAction);
  const [resolvedTaskData, setResolvedTaskData] = useState<TaskTemplate | null>(resolved.taskData);
  const consumerTask = creationId ? null : resolved.consumerTask;
  const taskData = resolvedTaskData;
  const coCreationTemplate = taskData?.coCreationTemplateId
    ? CO_CREATION_TEMPLATES.find(t => t.id === taskData.coCreationTemplateId) || null
    : null;

  const [creationTitle, setCreationTitle] = useState("");
  const [steps, setSteps] = useState<string[]>(taskData?.steps || []);
  const [editingStep, setEditingStep] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [taskStarted, setTaskStarted] = useState(false);
  const [attachments, setAttachments] = useState<{ name: string; content: string; type: string }[]>([]);
  const [focusedStep, setFocusedStep] = useState<number | null>(null);
  const [prelaunchDone, setPrelaunchDone] = useState(!!creationId);
  const [prelaunchIntent, setPrelaunchIntent] = useState("");
  const [prelaunchAnswers, setPrelaunchAnswers] = useState<Record<string, string>>({});
  const [followUpSuggestions, setFollowUpSuggestions] = useState<ConsumerTask[]>([]);
  const [taskArtifact, setTaskArtifact] = useState<string | null>(null);
  // Automation toggles: all steps auto except the last one
  const [autoSteps, setAutoSteps] = useState<boolean[]>(() =>
    (taskData?.steps || []).map((_, i, arr) => i < arr.length - 1)
  );
  const [workspaceMode, setWorkspaceMode] = useState<"chat" | "form">(initialMode);
  const [expandedStepIndex, setExpandedStepIndex] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const workspaceLabel = creationTitle || taskData?.label || "Task Workspace";
  const workspaceDescription = taskData?.description || "Refine the framework and run it when ready.";
  const prelaunchConfig = getPrelaunchConfig(workspaceLabel);

  const { showWalkthrough, dismiss: dismissWalkthrough } = useTaskWorkspaceWalkthrough();

  usePageTitle(workspaceLabel);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load creation from DB if creation param is present
  useEffect(() => {
    if (!creationId || !user) return;
    (async () => {
      const { data, error } = await supabase
        .from("user_creations")
        .select("*")
        .eq("id", creationId)
        .eq("user_id", user.id)
        .single();
      if (error || !data) {
        toast.error("Could not load creation");
        return;
      }
      setCreationTitle(data.title);
      setResolvedTaskData({
        label: data.title,
        description: (data.content as any)?.description || `Creation: ${data.title}`,
        steps: [],
      });
      const content = data.content as any;
      if (content?.artifact?.sections) {
        setSteps(content.artifact.sections.map((s: any) => `${s.heading}: ${s.content}`));
      } else if (content?.items) {
        setSteps(content.items.map((item: any) => item.text));
      } else if (Array.isArray(content)) {
        setSteps(content.map((s: any) => typeof s === "string" ? s : JSON.stringify(s)));
      }
      setMessages([{
        id: "welcome",
        role: "assistant",
        content: `Welcome back to **${data.title}**. You can continue editing, adjust any step, or run the task.\n\n- Click a step to focus on it\n- Tell me what to change\n- Hit **Run Task** when ready`,
      }]);
    })();
  }, [creationId, user]);

  // Initialize with a welcome message for new tasks
  useEffect(() => {
    if (taskData && !creationId) {
      setMessages([{
        id: "welcome",
        role: "assistant",
        content: `Here's your **${taskData.label}** task — ${steps.length} steps ready to go.\n\nYou can run it as-is, or tell me what to change. For example:\n- "Skip step 3"\n- "Add a step to check my email first"\n- "Make it focus on work contacts only"\n\nWhat would you like to adjust?`,
      }]);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStartTaskBuilder = () => {
    setPrelaunchDone(true);
    if (!prelaunchIntent.trim()) return;
    setMessages(prev => [
      ...prev,
      { id: `intent-${Date.now()}`, role: "user", content: prelaunchIntent.trim() },
      {
        id: `intent-reply-${Date.now() + 1}`,
        role: "assistant",
        content: `Perfect — I’ll tailor **${workspaceLabel}** around this outcome:\n\n> ${prelaunchIntent.trim()}\n\nReview the steps, tweak anything, then run.`
      }
    ]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} is too large (max 10MB)`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const isImage = file.type.startsWith("image/");
        setAttachments(prev => [...prev, {
          name: file.name,
          content: isImage ? `[Image: ${file.name}]` : (reader.result as string).slice(0, 5000),
          type: file.type,
        }]);
      };
      if (file.type.startsWith("image/")) {
        reader.readAsDataURL(file);
      } else {
        reader.readAsText(file);
      }
    });
    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = async () => {
    if ((!input.trim() && attachments.length === 0) || sending) return;
    
    const attachmentText = attachments.length > 0
      ? `\n\n[Attached files: ${attachments.map(a => a.name).join(", ")}]\n${attachments.map(a => a.content).join("\n")}`
      : "";
    
    const fullContent = (input.trim() + attachmentText).trim();
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: input.trim() || `Uploaded: ${attachments.map(a => a.name).join(", ")}` };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setAttachments([]);
    setSending(true);

    try {
      const stepFocus = focusedStep !== null
        ? `\n\nIMPORTANT: The user is specifically focused on Step ${focusedStep + 1}: "${steps[focusedStep]}". Their message is about THIS step only. Respond specifically about this step.`
        : "";
      const taskContext = `The user is customizing a task called "${workspaceLabel}". Current steps:\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}${stepFocus}\n\nUser says: ${fullContent}\n\nRespond helpfully. If they want to change steps, describe the changes you'd make. Keep responses concise.`;
      
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [{ role: "user", content: taskContext }],
          pageContext: { title: `Task: ${workspaceLabel}`, url: "/task-workspace" },
        },
      });

      if (error) throw error;
      const reply = data?.content || data?.reply || data?.message || "I couldn't process that. Try again?";
      
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: "assistant", content: reply }]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Something went wrong. Try rephrasing your request.",
      }]);
    } finally {
      setSending(false);
    }
  };

  const handleEditStep = (index: number) => {
    setEditingStep(index);
    setEditValue(steps[index]);
  };

  const saveStepEdit = () => {
    if (editingStep === null) return;
    const updated = [...steps];
    updated[editingStep] = editValue;
    setSteps(updated);
    setEditingStep(null);
    setEditValue("");
  };

  const removeStep = (index: number) => {
    setSteps(prev => prev.filter((_, i) => i !== index));
  };

  const addStep = () => {
    setSteps(prev => [...prev, "New step — click to edit"]);
    // New step becomes the last, so set it to manual; previous last becomes auto
    setAutoSteps(prev => {
      const updated = [...prev];
      if (updated.length > 0) updated[updated.length - 1] = true; // previous last → auto
      return [...updated, false]; // new last → manual
    });
    setEditingStep(steps.length);
    setEditValue("New step — click to edit");
  };

  const toggleAutoStep = (index: number) => {
    setAutoSteps(prev => {
      const updated = [...prev];
      updated[index] = !updated[index];
      return updated;
    });
  };

  // Keep autoSteps in sync when steps change length (e.g. removal)
  useEffect(() => {
    setAutoSteps(prev => {
      if (prev.length === steps.length) return prev;
      const updated = steps.map((_, i) => prev[i] ?? i < steps.length - 1);
      return updated;
    });
  }, [steps.length]);

  const handleFormComplete = (preview: CoCreationPreview) => {
    const generatedSteps = preview.sections.map((section) => `${section.heading}: ${section.content}`);
    if (generatedSteps.length > 0) {
      setSteps(generatedSteps);
      setFocusedStep(null);
      setMessages(prev => [...prev, {
        id: `form-${Date.now()}`,
        role: "assistant",
        content: `Great — I converted your form into a framework with ${generatedSteps.length} steps. Now we can refine anything in chat before you run it.`,
      }]);
      toast.success("Framework generated from form");
    }
    setWorkspaceMode("chat");
  };

  // Build post-run guidance based on task label
  const getPostRunGuidance = (label: string): string => {
    const lower = label.toLowerCase();
    if (lower.includes("social media") || lower.includes("augmentation"))
      return `\n\n---\n\n🚀 **What to do next:**\n1. Open your social media (X, LinkedIn, etc.) in a new tab\n2. The Glass AI browser extension will activate automatically\n3. Look for the Glass overlay in the bottom-right corner\n4. Click "Draft reply" on any post to use your new voice profile\n\n> **Tip:** If you don't see the overlay, make sure the Glass AI extension is installed and enabled.`;
    if (lower.includes("outreach") || lower.includes("email"))
      return `\n\n---\n\n🚀 **What to do next:**\n1. Go to **Campaigns** to review your drafted outreach\n2. Verify the email drafts and recipient list\n3. Hit "Send" when you're ready — or schedule them for later`;
    if (lower.includes("site") || lower.includes("page") || lower.includes("micro"))
      return `\n\n---\n\n🚀 **What to do next:**\n1. Check **My Creations** to see your published page\n2. Click "Open Live Page" to preview it\n3. Share the link with your audience`;
    if (lower.includes("party") || lower.includes("event") || lower.includes("invite"))
      return `\n\n---\n\n🚀 **What to do next:**\n1. Review the invite in **My Creations**\n2. Copy the shareable link and send it to your guests\n3. Want to send it as an email campaign? Create a follow-up task!`;
    return `\n\n---\n\n🚀 **What to do next:**\n1. Review the results above\n2. Save this to **My Creations** if you'd like to revisit it\n3. Want to chain another task? Describe what you'd like to do next in the chat.`;
  };

  const handleRunTask = async () => {
    setTaskStarted(true);
    
    const runningMsgId = `run-${Date.now()}`;
    setMessages(prev => [...prev, {
      id: runningMsgId,
      role: "assistant",
      content: `⏳ **Running task: ${workspaceLabel}**\n\nExecuting ${steps.length} steps…`,
    }]);

    try {
      const taskPrompt = `You are Glass AI, executing a task for the user. The task is "${workspaceLabel}".

Here are the steps to execute:
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Execute each step and provide concrete, actionable results. For each step:
- Show what you found or did
- Provide specific details, names, drafts, or recommendations
- Use markdown formatting for readability

If a step requires access to external services you don't have (like email or calendar), describe what WOULD happen and provide the draft content ready to use.

Deliver the full results now.`;

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [{ role: "user", content: taskPrompt }],
          pageContext: { title: `Task: ${workspaceLabel}`, url: "/task-workspace" },
        },
      });

      if (error) throw error;
      const reply = data?.content || data?.reply || data?.message || "Task completed but no output was generated.";
      const guidance = getPostRunGuidance(workspaceLabel);

      setMessages(prev => prev.map(msg =>
        msg.id === runningMsgId
          ? { ...msg, content: `✅ **Task Complete: ${workspaceLabel}**\n\n${reply}${guidance}` }
          : msg
      ));
      toast.success("Task complete — results are in the chat.");
    } catch (err) {
      setMessages(prev => prev.map(msg =>
        msg.id === runningMsgId
          ? { ...msg, content: `❌ **Task failed**\n\nSomething went wrong while running the task. You can try again or adjust the steps.\n\n${err instanceof Error ? err.message : "Unknown error"}` }
          : msg
      ));
      setTaskStarted(false);
      toast.error("Task failed — check the chat for details.");
    }
  };

  // If loading a creation, show loading state until fetch completes
  if (creationId && steps.length === 0 && messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading creation…</p>
      </div>
    );
  }

  if (!taskData && !creationId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-muted-foreground">Task not found.</p>
        <Button variant="ghost" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </Button>
      </div>
    );
  }


  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      {showWalkthrough && <TaskWorkspaceWalkthrough onDismiss={dismissWalkthrough} />}
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex-1">
          <h1 className="text-xl font-bold text-foreground">{workspaceLabel}</h1>
          <p className="text-sm text-muted-foreground">{workspaceDescription}</p>
        </div>
        {coCreationTemplate && !creationId && (
          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-border bg-card p-1">
            <Button
              type="button"
              size="sm"
              variant={workspaceMode === "chat" ? "default" : "ghost"}
              className="h-8 px-3 text-xs gap-1.5"
              onClick={() => setWorkspaceMode("chat")}
            >
              <MessageCircle className="w-3.5 h-3.5" /> Co-create
            </Button>
            <Button
              type="button"
              size="sm"
              variant={workspaceMode === "form" ? "default" : "ghost"}
              className="h-8 px-3 text-xs gap-1.5"
              onClick={() => setWorkspaceMode("form")}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Form
            </Button>
          </div>
        )}
        <Button
          onClick={handleRunTask}
          disabled={taskStarted}
          className="gap-2"
        >
          {taskStarted ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Running...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> Run Task
            </>
          )}
        </Button>
      </motion.div>

      {coCreationTemplate && !creationId && (
        <div className="sm:hidden flex items-center gap-2 rounded-xl border border-border bg-card p-1">
          <Button
            type="button"
            size="sm"
            variant={workspaceMode === "chat" ? "default" : "ghost"}
            className="h-8 px-3 text-xs gap-1.5"
            onClick={() => setWorkspaceMode("chat")}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Co-create
          </Button>
          <Button
            type="button"
            size="sm"
            variant={workspaceMode === "form" ? "default" : "ghost"}
            className="h-8 px-3 text-xs gap-1.5"
            onClick={() => setWorkspaceMode("form")}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Form
          </Button>
        </div>
      )}

      {workspaceMode === "form" && coCreationTemplate && !creationId ? (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
          <CoCreationFlow
            template={coCreationTemplate}
            onComplete={(preview) => handleFormComplete(preview)}
            onCancel={() => setWorkspaceMode("chat")}
          />
        </div>
      ) : (
        <>
          {/* Main content: Task Steps + Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Task Steps Panel */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 space-y-4"
        >
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Task Steps</h2>
              </div>
              <Badge variant="secondary" className="text-[10px]">
                {steps.length} steps
              </Badge>
            </div>

            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {steps.map((step, i) => (
                  <motion.div
                    key={`${i}-${step.slice(0, 20)}`}
                    layout
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: i * 0.05 }}
                    className={`group flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                      focusedStep === i
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                        : "border-border/50 bg-background/50 hover:border-primary/20"
                    }`}
                    onClick={() => {
                      if (steps[i].length > 120) {
                        setExpandedStepIndex(i);
                      } else if (focusedStep === i) {
                        setFocusedStep(null);
                      } else {
                        setFocusedStep(i);
                      }
                    }}
                  >
                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                      <GripVertical className="w-3 h-3 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        focusedStep === i ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
                      }`}>
                        {i + 1}
                      </div>
                    </div>

                    {editingStep === i ? (
                      <div className="flex-1 flex gap-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && saveStepEdit()}
                          className="flex-1 text-sm bg-transparent border-b border-primary/30 outline-none text-foreground"
                          autoFocus
                        />
                        <Button size="sm" variant="ghost" onClick={saveStepEdit} className="h-6 px-2 text-xs">
                          Save
                        </Button>
                      </div>
                    ) : (
                      <div className="flex-1 flex items-start justify-between gap-2">
                        <span className="text-sm text-foreground/90 leading-relaxed line-clamp-3">{step}</span>
                        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {step.length > 120 && (
                            <button
                              onClick={() => setExpandedStepIndex(i)}
                              className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
                              title="View full step"
                            >
                              <Maximize2 className="w-3 h-3" />
                            </button>
                          )}
                          {/* Automation toggle */}
                          <div className="flex items-center gap-1" title={autoSteps[i] ? "Auto — will run automatically" : "Manual — requires your approval"}>
                            <Zap className={`w-3 h-3 transition-colors ${autoSteps[i] ? "text-emerald-400" : "text-muted-foreground/40"}`} />
                            <Switch
                              checked={autoSteps[i] ?? false}
                              onCheckedChange={() => toggleAutoStep(i)}
                              className="h-4 w-8 data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-muted"
                            />
                          </div>
                          <div className="w-px h-4 bg-border/50" />
                          <button
                            onClick={() => {
                              setFocusedStep(focusedStep === i ? null : i);
                            }}
                            className={`p-1 rounded transition-colors ${
                              focusedStep === i
                                ? "bg-primary/20 text-primary"
                                : "opacity-0 group-hover:opacity-100 hover:bg-primary/10 text-muted-foreground hover:text-primary"
                            }`}
                            title={focusedStep === i ? "Unfocus this step" : "Chat about this step"}
                          >
                            <MessageCircle className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleEditStep(i)}
                            className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => removeStep(i)}
                            className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={addStep}
              className="mt-3 w-full text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              + Add a step
            </Button>
          </div>

          {/* Capabilities if from consumer library */}
          {consumerTask?.capabilities && (
            <div className="rounded-2xl border border-border/50 bg-card/50 p-4">
              <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">What this task can do</h3>
              <ul className="space-y-2">
                {consumerTask.capabilities.map((cap, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    {cap}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>

        {/* Chat Panel */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          className="lg:col-span-3"
        >
          <div className="rounded-2xl border border-border bg-card flex flex-col h-[520px]">
            {/* Chat header */}
            <div className="flex items-center gap-2 p-4 border-b border-border">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
              </div>
              {focusedStep !== null ? (
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-sm font-medium text-primary">
                    Editing Step {focusedStep + 1}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {steps[focusedStep]?.slice(0, 40)}…
                  </span>
                  <button
                    onClick={() => setFocusedStep(null)}
                    className="ml-auto shrink-0 p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    title="Clear step focus"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-sm font-medium text-foreground">Adjust this task</span>
                  <Badge variant="outline" className="text-[10px] ml-auto">Click a step to focus</Badge>
                </>
              )}
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted text-foreground rounded-bl-md"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        msg.content
                      )}
                    </div>
                  </div>
                ))}
                {sending && (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-muted rounded-2xl rounded-bl-md px-5 py-4 flex items-center gap-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span className="text-xs text-muted-foreground">Glass is thinking...</span>
                    </div>
                  </motion.div>
                )}
                <div ref={chatEndRef} />
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="px-5 py-4 border-t border-border space-y-3">
              {/* Attachments preview */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-xs text-foreground/80">
                      {att.type.startsWith("image/") ? (
                        <ImageIcon className="w-3 h-3 text-primary" />
                      ) : (
                        <FileText className="w-3 h-3 text-primary" />
                      )}
                      <span className="truncate max-w-[120px]">{att.name}</span>
                      <button onClick={() => removeAttachment(i)} className="hover:text-destructive transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2 rounded-2xl border border-border bg-background/50 px-3 py-2 focus-within:border-primary/30 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".txt,.md,.csv,.json,.pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.pptx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                  title="Attach a file"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={focusedStep !== null ? `How should Step ${focusedStep + 1} work differently?` : "Tell me what to change about this task..."}
                  className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 px-1 py-1 flex-1 text-sm"
                  rows={1}
                />
                <button
                  onClick={handleSend}
                  disabled={(!input.trim() && attachments.length === 0) || sending}
                  className="shrink-0 h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
          </div>
        </>
      )}

      {/* Expanded step detail dialog */}
      <Dialog open={expandedStepIndex !== null} onOpenChange={(open) => { if (!open) setExpandedStepIndex(null); }}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                {expandedStepIndex !== null ? expandedStepIndex + 1 : ""}
              </div>
              Step {expandedStepIndex !== null ? expandedStepIndex + 1 : ""} Details
            </DialogTitle>
            <DialogDescription>Full content for this step</DialogDescription>
          </DialogHeader>
          <div className="prose prose-sm dark:prose-invert max-w-none mt-2">
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {expandedStepIndex !== null ? steps[expandedStepIndex] : ""}
            </p>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={() => {
              if (expandedStepIndex !== null) {
                handleEditStep(expandedStepIndex);
                setExpandedStepIndex(null);
              }
            }}>
              <Pencil className="w-3 h-3 mr-1.5" /> Edit
            </Button>
            <Button size="sm" onClick={() => {
              if (expandedStepIndex !== null) {
                setFocusedStep(expandedStepIndex);
                setExpandedStepIndex(null);
              }
            }}>
              <MessageCircle className="w-3 h-3 mr-1.5" /> Chat about this
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
