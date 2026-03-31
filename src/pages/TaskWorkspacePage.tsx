/**
 * TaskWorkspacePage — Dedicated workspace for running a single task.
 * 
 * Shows the task template (steps, description, capabilities) on the left,
 * and a chat panel on the right for the user to adjust the task before running it.
 * Each suggestion card opens its own isolated workspace session.
 */
import { useState, useRef, useEffect, useCallback, lazy, Suspense } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Play, Send, Loader2, CheckCircle2, Pencil,
  Sparkles, ChevronRight, GripVertical, Paperclip, X, FileText,
  Image as ImageIcon, MessageCircle, XCircle, SlidersHorizontal, Zap, Maximize2,
  ExternalLink, Share2, ArrowRight, Plus, ArrowDown, ArrowUp, Link2
} from "lucide-react";
import ContextualNudge from "@/components/ContextualNudge";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { TASK_LIBRARY as CONSUMER_TASK_LIBRARY, type UnifiedTask as ConsumerTask } from "@/lib/task-library";
import { resolveIcon } from "@/lib/task-icons";
import { getExternalTaskById, buildLaunchUrl, type ExternalTaskManifest } from "@/lib/external-task-manifest";
import CoCreationFlow, { CO_CREATION_TEMPLATES, type CoCreationPreview } from "@/components/home/CoCreationFlow";
import TaskWorkspaceWalkthrough, { useTaskWorkspaceWalkthrough } from "@/components/onboarding/TaskWorkspaceWalkthrough";
const BusinessAssessmentPipeline = lazy(() => import("@/components/assessment/BusinessAssessmentPipeline"));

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

// ─── Prelaunch configuration per task type ───
interface PrelaunchConfig {
  questions: { label: string; placeholder: string }[];
  requiredLabel: string;
  requiredPlaceholder: string;
}

function getPrelaunchConfig(label: string): PrelaunchConfig {
  const lower = label.toLowerCase();

  if (lower.includes("audit") || lower.includes("crawl") || lower.includes("seo") || lower.includes("score") || lower.includes("standards")) {
    return {
      requiredLabel: "Website URL to audit",
      requiredPlaceholder: "https://example.com",
      questions: [
        { label: "Focus areas", placeholder: "e.g. SEO, accessibility, performance, content (or leave blank for all)" },
      ],
    };
  }

  if (lower.includes("site") || lower.includes("website") || lower.includes("build a") || lower.includes("launch a")) {
    return {
      requiredLabel: "Business/brand name and value proposition",
      requiredPlaceholder: "e.g. Acme Consulting — we help startups scale",
      questions: [
        { label: "Target audience", placeholder: "Who is this site for?" },
        { label: "Domain", placeholder: "Do you have a domain, or should we propose one?" },
      ],
    };
  }

  if (lower.includes("social") || lower.includes("augmentation")) {
    return {
      requiredLabel: "Which platforms are you focused on?",
      requiredPlaceholder: "e.g. X, LinkedIn",
      questions: [
        { label: "Voice/tone", placeholder: "How should replies sound?" },
      ],
    };
  }

  if (lower.includes("outreach") || lower.includes("campaign") || lower.includes("email")) {
    return {
      requiredLabel: "Who are you trying to reach?",
      requiredPlaceholder: "e.g. SaaS founders in healthcare",
      questions: [
        { label: "Offer/value", placeholder: "What are you leading with?" },
      ],
    };
  }

  if (lower.includes("career")) {
    return {
      requiredLabel: "Role or career direction",
      requiredPlaceholder: "e.g. Product Manager at an AI company",
      questions: [],
    };
  }

  if (lower.includes("party") || lower.includes("event") || lower.includes("invite") || lower.includes("reunion")) {
    return {
      requiredLabel: "What's the event?",
      requiredPlaceholder: "e.g. Sarah's 7th Birthday Party, July 15",
      questions: [
        { label: "Location", placeholder: "Where is it?" },
        { label: "Special details", placeholder: "Theme, RSVP deadline, etc." },
      ],
    };
  }

  if (lower.includes("announcement") || lower.includes("baby") || lower.includes("wedding") || lower.includes("memorial")) {
    return {
      requiredLabel: "What are you announcing?",
      requiredPlaceholder: "Brief description of the announcement",
      questions: [
        { label: "Who should see this?", placeholder: "Family, friends, public?" },
      ],
    };
  }

  return {
    requiredLabel: "What outcome should this task deliver?",
    requiredPlaceholder: "Describe the end result you want",
    questions: [
      { label: "Constraints", placeholder: "Tone, audience, timeline, format (optional)" },
    ],
  };
}

// ─── Follow-up task suggestions ───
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
    addById("social-augmentation-personal");
    addById("draft-social-posts");
  }
  if (lower.includes("audit") || lower.includes("seo")) {
    addById("website-audit-review");
    addById("social-audit");
  }
  if (lower.includes("event") || lower.includes("party") || lower.includes("invite")) {
    addById("social-augmentation-personal");
    addById("photo-album");
  }
  if (lower.includes("career")) {
    addById("linkedin-outreach");
    addById("social-augmentation-personal");
  }
  if (lower.includes("outreach") || lower.includes("campaign")) {
    addById("email-followup");
    addById("social-augmentation-personal");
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
 * 1b. External task manifest (ext-* prefixed tasks from external projects)
 * 2. Consumer task library (500+ tasks matched by id, label, or prompt)
 * 3. Falls back to generating a dynamic task from the raw task string
 */
function resolveTask(taskActionRaw: string): { taskData: TaskTemplate | null; consumerTask: ConsumerTask | null; externalTask: ExternalTaskManifest | null } {
  const taskAction = normalizeTaskAction(taskActionRaw);

  // 1. Check hardcoded map first
  const mapped = SUGGESTED_TASK_MAP[taskAction];
  if (mapped) {
    const ct = CONSUMER_TASK_LIBRARY.find(t =>
      t.prompt.toLowerCase().includes(taskAction.toLowerCase()) ||
      t.label.toLowerCase().includes((mapped.label || "").toLowerCase())
    );
    return { taskData: mapped, consumerTask: ct || null, externalTask: null };
  }

  // 1b. Check external task manifest
  const extTask = getExternalTaskById(taskAction);
  if (extTask) {
    return {
      taskData: {
        label: extTask.label,
        description: extTask.description,
        steps: extTask.outputs.deliverables.map(d => `Deliver: ${d}`),
      },
      consumerTask: null,
      externalTask: extTask,
    };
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
      externalTask: null,
    };
  }

  // 3. Dynamic fallback — create a task from the raw string
  // Steps will be generated by AI after prelaunch brief is submitted
  if (taskAction.trim().length > 0) {
    return {
      taskData: {
        label: taskAction,
        description: `Glass AI will help you with: ${taskAction}`,
        steps: [], // Empty — AI will generate steps after prelaunch
      },
      consumerTask: null,
      externalTask: null,
    };
  }

  return { taskData: null, consumerTask: null, externalTask: null };
}

// ─── SortableStep component for drag-and-drop reordering ───
interface SortableStepProps {
  id: string;
  index: number;
  step: string;
  isEditing: boolean;
  editValue: string;
  isFocused: boolean;
  isAuto: boolean;
  onEditChange: (v: string) => void;
  onSaveEdit: () => void;
  onStartEdit: () => void;
  onRemove: () => void;
  onToggleFocus: () => void;
  onToggleAuto: () => void;
  onExpand: () => void;
  onInsertAbove: () => void;
  onInsertBelow: () => void;
  onClick: () => void;
}

function SortableStep({
  id, index, step, isEditing, editValue, isFocused, isAuto,
  onEditChange, onSaveEdit, onStartEdit, onRemove, onToggleFocus,
  onToggleAuto, onExpand, onInsertAbove, onInsertBelow, onClick,
}: SortableStepProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ delay: index * 0.05 }}
      className={`group relative flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
        isFocused
          ? "border-primary bg-primary/5 ring-1 ring-primary/20"
          : "border-border/50 bg-background/50 hover:border-primary/20"
      }`}
      onClick={onClick}
    >
      <div className="flex items-center gap-2 shrink-0 pt-0.5">
        <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
          <GripVertical className="w-3 h-3 text-muted-foreground/50 hover:text-muted-foreground transition-opacity" />
        </div>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
          isFocused ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
        }`}>
          {index + 1}
        </div>
      </div>

      {isEditing ? (
        <div className="flex-1 flex gap-2" onClick={(e) => e.stopPropagation()}>
          <input
            value={editValue}
            onChange={(e) => onEditChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSaveEdit()}
            className="flex-1 text-sm bg-transparent border-b border-primary/30 outline-none text-foreground"
            autoFocus
          />
          <Button size="sm" variant="ghost" onClick={onSaveEdit} className="h-6 px-2 text-xs">
            Save
          </Button>
        </div>
      ) : (
        <div className="flex-1 flex items-start justify-between gap-2">
          <span className="text-sm text-foreground/90 leading-relaxed line-clamp-3">{step}</span>
          <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
            {step.length > 120 && (
              <button onClick={onExpand} className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100" title="View full step">
                <Maximize2 className="w-3 h-3" />
              </button>
            )}
            <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={onInsertAbove} className="p-0.5 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Insert step above">
                <ArrowUp className="w-2.5 h-2.5" />
              </button>
              <button onClick={onInsertBelow} className="p-0.5 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Insert step below">
                <ArrowDown className="w-2.5 h-2.5" />
              </button>
            </div>
            <div className="flex items-center gap-1" title={isAuto ? "Auto — will run automatically" : "Manual — requires your approval"}>
              <Zap className={`w-3 h-3 transition-colors ${isAuto ? "text-primary" : "text-muted-foreground/40"}`} />
              <Switch checked={isAuto} onCheckedChange={onToggleAuto} className="h-4 w-8" />
            </div>
            <div className="w-px h-4 bg-border/50" />
            <button
              onClick={onToggleFocus}
              className={`p-1 rounded transition-colors ${
                isFocused ? "bg-primary/20 text-primary" : "opacity-0 group-hover:opacity-100 hover:bg-primary/10 text-muted-foreground hover:text-primary"
              }`}
              title={isFocused ? "Unfocus this step" : "Refine this step"}
            >
              <MessageCircle className="w-3 h-3" />
            </button>
            <button onClick={onStartEdit} className="p-1 rounded hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors opacity-0 group-hover:opacity-100">
              <Pencil className="w-3 h-3" />
            </button>
            <button onClick={onRemove} className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100">
              ×
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function TaskWorkspacePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const taskAction = searchParams.get("task") || "";
  const normalizedTaskAction = normalizeTaskAction(taskAction);
  const creationId = searchParams.get("creation") || "";
  const initialMode = searchParams.get("mode") === "form" ? "form" : "chat";

  // Only resolve from task library if NOT loading a creation from DB
  const resolved = creationId ? { taskData: null, consumerTask: null, externalTask: null } : resolveTask(normalizedTaskAction);
  const [resolvedTaskData, setResolvedTaskData] = useState<TaskTemplate | null>(resolved.taskData);
  const consumerTask = creationId ? null : resolved.consumerTask;
  const externalTask = creationId ? null : resolved.externalTask;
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
  // Plan Preview state — shows AI approach before generating steps
  const [planPreview, setPlanPreview] = useState<{
    dimensions: string[];
    approach: string;
    verificationCriteria: string[];
    brief: string;
  } | null>(null);
  const [showPlanPreview, setShowPlanPreview] = useState(false);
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

  // Route tasks with path-style actions (e.g. /career) to their dedicated page
  useEffect(() => {
    if (creationId) return;

    const promptRoute = consumerTask?.prompt?.trim();
    const routeTarget = promptRoute?.startsWith("/")
      ? promptRoute
      : normalizedTaskAction.startsWith("/")
        ? normalizedTaskAction
        : null;

    if (routeTarget) {
      navigate(routeTarget, { replace: true });
    }
  }, [creationId, consumerTask, navigate, normalizedTaskAction]);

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

  // Initialize with a welcome message for new tasks (only if prelaunch is already done, e.g. creationId)
  useEffect(() => {
    if (taskData && !creationId && prelaunchDone && messages.length === 0) {
      setMessages([{
        id: "welcome",
        role: "assistant",
        content: `Here's your **${taskData.label}** task — ${steps.length} steps ready to go.\n\nYou can run it as-is, or tell me what to change. For example:\n- "Skip step 3"\n- "Add a step to check my email first"\n- "Make it focus on work contacts only"\n\nWhat would you like to adjust?`,
      }]);
    }
  }, [prelaunchDone]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Prelaunch handlers ───
  const [generatingSteps, setGeneratingSteps] = useState(false);

  const handleStartTaskBuilder = async () => {
    if (!prelaunchIntent.trim()) {
      toast.error("Please fill in the required field.");
      return;
    }

    const briefParts = [`> **${prelaunchConfig.requiredLabel}:** ${prelaunchIntent.trim()}`];
    Object.entries(prelaunchAnswers)
      .filter(([, v]) => v.trim())
      .forEach(([k, v]) => briefParts.push(`> **${k}:** ${v}`));
    const briefText = briefParts.join("\n");

    setGeneratingSteps(true);

    // Generate a plan preview first (the "productive friction" step)
    try {
      const planPrompt = `You are Glass AI, a task planning assistant. The user wants help with: "${workspaceLabel}"

User's brief:
${prelaunchConfig.requiredLabel}: ${prelaunchIntent.trim()}
${Object.entries(prelaunchAnswers).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join("\n")}

Before generating steps, create a PLAN PREVIEW that shows the user your approach. Return ONLY a JSON object with these fields:
{
  "approach": "A 2-3 sentence summary of how you'll tackle this task and what methodology you'll use",
  "dimensions": ["3-5 key dimensions or areas you'll focus on"],
  "verificationCriteria": ["3-4 specific criteria you'll use to verify quality of the output"],
  "steps": ["5-7 specific, actionable steps - concrete actions, not generic filler"]
}

IMPORTANT: Return ONLY valid JSON, nothing else.`;

      console.log("[TaskWorkspace] Invoking chat for plan preview...");
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [{ role: "user", content: planPrompt }],
          pageContext: { title: "Task Planning", url: "/task-workspace" },
        },
      });

      if (error) {
        console.error("[TaskWorkspace] Plan preview error:", error);
      } else {
        console.log("[TaskWorkspace] Plan preview response:", data);
        const reply = data?.content || data?.reply || data?.message || "";
        const jsonMatch = reply.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[0]);
            setPlanPreview({
              approach: parsed.approach || "Glass will analyze your request and deliver structured results.",
              dimensions: Array.isArray(parsed.dimensions) ? parsed.dimensions : [],
              verificationCriteria: Array.isArray(parsed.verificationCriteria) ? parsed.verificationCriteria : [],
              brief: briefText,
            });
            // Store the generated steps for when user approves
            if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
              setSteps(parsed.steps.map((s: unknown) => String(s)));
              setAutoSteps(parsed.steps.map((_: unknown, i: number, arr: unknown[]) => i < arr.length - 1));
            }
            setShowPlanPreview(true);
            setGeneratingSteps(false);
            return; // Don't proceed to workspace yet
          } catch (parseErr) {
            console.error("[TaskWorkspace] JSON parse error:", parseErr, "Raw reply:", reply);
          }
        } else {
          console.warn("[TaskWorkspace] No JSON found in reply:", reply);
        }
      }
    } catch (err) {
      console.error("[TaskWorkspace] Plan generation exception:", err);
    }

    // Fallback: skip plan preview and go straight to workspace
    await generateStepsAndProceed(briefText);
  };

  const handleApprovePlan = () => {
    setShowPlanPreview(false);
    setPrelaunchDone(true);
    const briefText = planPreview?.brief || "";
    setMessages([{
      id: "welcome",
      role: "assistant",
      content: `Here's your **${workspaceLabel}** task — ${steps.length} steps ready to go.\n\n📋 **Your brief:**\n${briefText}\n\n🎯 **Approach:** ${planPreview?.approach || ""}\n\nReview the steps, tweak anything, then hit **Run Task**.`,
    }]);
  };

  const handleRejectPlan = () => {
    // Go back to prelaunch to adjust the brief
    setShowPlanPreview(false);
    setPlanPreview(null);
    setGeneratingSteps(false);
  };

  const generateStepsAndProceed = async (briefText: string) => {
    let generatedStepCount = steps.length;

    if (steps.length === 0) {
      let newSteps: string[] = [];
      try {
        const prompt = `You are Glass AI, a task planning assistant. The user wants to create a custom task.

Task description: "${workspaceLabel}"

User's brief:
${prelaunchConfig.requiredLabel}: ${prelaunchIntent.trim()}
${Object.entries(prelaunchAnswers).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join("\n")}

Generate exactly 5-7 specific, actionable steps for this task. Each step should be a concrete action directly relevant to what the user described — not generic filler like "understand your request" or "gather context". 

Steps should read like a project plan someone could follow. Example for a website audit task:
["Crawl the target URL and extract page metadata, load speed, and mobile responsiveness scores", "Analyze SEO structure including meta tags, headings, alt text, and sitemap", ...]

IMPORTANT: Return ONLY a JSON array of strings, nothing else.`;

        const { data, error } = await supabase.functions.invoke("chat", {
          body: {
            messages: [{ role: "user", content: prompt }],
            pageContext: { title: "Task Planning", url: "/task-workspace" },
          },
        });

        if (!error) {
          const reply = data?.content || data?.reply || data?.message || "";
          const jsonMatch = reply.match(/\[[\s\S]*\]/);
          if (jsonMatch) {
            try {
              const parsed = JSON.parse(jsonMatch[0]);
              if (Array.isArray(parsed) && parsed.length > 0) {
                newSteps = parsed.map((s: unknown) => String(s));
              }
            } catch {
              const lines = reply.split("\n").filter((l: string) => l.trim().length > 10 && !l.startsWith("[") && !l.startsWith("]"));
              if (lines.length >= 3) {
                newSteps = lines.map((l: string) => l.replace(/^\d+\.\s*/, "").replace(/^["']|["'],?$/g, "").trim());
              }
            }
          }
        }
      } catch {
        // Fallback
      }

      if (newSteps.length === 0) {
        newSteps = [
          `Analyze the request: ${prelaunchIntent.trim().slice(0, 80)}`,
          "Research and gather required information",
          "Develop the approach and draft output",
          "Execute and produce the deliverable",
          "Review results and refine together",
        ];
      }

      setSteps(newSteps);
      setAutoSteps(newSteps.map((_, i) => i < newSteps.length - 1));
      generatedStepCount = newSteps.length;
    }

    setGeneratingSteps(false);
    setPrelaunchDone(true);
    setMessages([{
      id: "welcome",
      role: "assistant",
      content: `Here's your **${workspaceLabel}** task — ${generatedStepCount} steps ready to go.\n\n📋 **Your brief:**\n${briefText}\n\nReview the steps, tweak anything, then hit **Run Task**.`,
    }]);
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
    if (focusedStep === index) setFocusedStep(null);
  };

  const insertStep = (atIndex: number) => {
    setSteps(prev => {
      const updated = [...prev];
      updated.splice(atIndex, 0, "New step — click to edit");
      return updated;
    });
    setAutoSteps(prev => {
      const updated = [...prev];
      updated.splice(atIndex, 0, true);
      return updated;
    });
    setEditingStep(atIndex);
    setEditValue("New step — click to edit");
  };

  const addStep = () => {
    setSteps(prev => [...prev, "New step — click to edit"]);
    setAutoSteps(prev => {
      const updated = [...prev];
      if (updated.length > 0) updated[updated.length - 1] = true;
      return [...updated, false];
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

  // DnD sensors and handler
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Stable step IDs for drag-and-drop
  const stepIdList = steps.map((_, i) => `step-${i}`);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = stepIdList.indexOf(active.id as string);
    const newIndex = stepIdList.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;
    setSteps(prev => arrayMove(prev, oldIndex, newIndex));
    setAutoSteps(prev => arrayMove(prev, oldIndex, newIndex));
    if (focusedStep === oldIndex) setFocusedStep(newIndex);
  }, [stepIdList, focusedStep]);

  const handleStepFocus = (index: number) => {
    if (focusedStep === index) {
      setFocusedStep(null);
      return;
    }
    setFocusedStep(index);
    // Add a scoped message when entering step focus mode
    setMessages(prev => [...prev, {
      id: `focus-${Date.now()}`,
      role: "assistant",
      content: `🔍 **Refining Step ${index + 1}:** "${steps[index]}"\n\nTell me how you want this step to work differently. I'll update it when you're happy.`,
    }]);
  };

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

  // ─── Run Task with prelaunch context ───
  const handleRunTask = async () => {
    setTaskStarted(true);
    
    const runningMsgId = `run-${Date.now()}`;
    setMessages(prev => [...prev, {
      id: runningMsgId,
      role: "assistant",
      content: `⏳ **Running task: ${workspaceLabel}**\n\nExecuting ${steps.length} steps…`,
    }]);

    // Build context from prelaunch answers
    const briefParts: string[] = [];
    if (prelaunchIntent.trim()) {
      briefParts.push(`${prelaunchConfig.requiredLabel}: ${prelaunchIntent.trim()}`);
    }
    Object.entries(prelaunchAnswers)
      .filter(([, v]) => v.trim())
      .forEach(([k, v]) => briefParts.push(`${k}: ${v}`));
    const briefContext = briefParts.length > 0
      ? `\n\nUser's brief:\n${briefParts.join("\n")}\n\nIMPORTANT: Use this brief to guide your work. Do NOT make up or assume information the user didn't provide.`
      : "";

    try {
      const taskPrompt = `You are Glass AI, executing a task for the user. The task is "${workspaceLabel}".
${briefContext}
Here are the steps to execute:
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

Execute each step and provide concrete, actionable results. For each step:
- Show what you found or did
- Provide specific details, names, drafts, or recommendations
- Use markdown formatting for readability

If a step requires a URL or specific input that the user provided in their brief, use that. If critical information is missing, say so clearly — do NOT invent URLs, names, or data.

Deliver the full results now.`;

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [{ role: "user", content: taskPrompt }],
          pageContext: { title: `Task: ${workspaceLabel}`, url: "/task-workspace" },
        },
      });

      if (error) throw error;
      const reply = data?.content || data?.reply || data?.message || "Task completed but no output was generated.";

      // Store the artifact
      setTaskArtifact(reply);

      // Generate follow-up suggestions
      const suggestions = getFollowUpSuggestions(consumerTask, workspaceLabel);
      setFollowUpSuggestions(suggestions);

      setMessages(prev => prev.map(msg =>
        msg.id === runningMsgId
          ? { ...msg, content: `✅ **Task Complete: ${workspaceLabel}**\n\nResults are ready — scroll down to see your deliverable.` }
          : msg
      ));
      toast.success("Task complete!");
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

  // ═══════════════════════════════════════════════════════════
  // BUSINESS ASSESSMENT PIPELINE — special full-page mode
  // ═══════════════════════════════════════════════════════════
  if (taskAction === "business-idea-assessment" && !creationId) {
    return (
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        <div className="px-4 pt-2">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </div>
        <Suspense fallback={<div className="flex items-center justify-center flex-1"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>}>
          <BusinessAssessmentPipeline />
        </Suspense>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // EXTERNAL TASK GATE — collect inputs then launch external tool
  // ═══════════════════════════════════════════════════════════
  if (externalTask && !prelaunchDone && !creationId) {
    const extInputs = externalTask.inputs;
    const handleLaunchExternal = () => {
      // Validate required fields
      const missing = extInputs.required.filter(f => !prelaunchAnswers[f.key]?.trim());
      if (missing.length > 0) {
        toast.error(`Please fill in: ${missing.map(f => f.label).join(", ")}`);
        return;
      }
      const url = buildLaunchUrl(externalTask, prelaunchAnswers);
      window.open(url, "_blank", "noopener,noreferrer");
      toast.success(`Launched ${externalTask.label} — check the new tab`);
      // Mark as done so they see the workspace view with chaining options
      setPrelaunchDone(true);
      setMessages([{
        id: "ext-launch",
        role: "assistant",
        content: `✅ **${externalTask.label}** has been launched in a new tab.\n\nThis tool is powered by **${externalTask.integration.sourceProject}**.\n\n**What you'll get:**\n${externalTask.outputs.deliverables.map(d => `- ${d}`).join("\n")}\n\nWhen you're done, come back here to chain follow-up tasks or save the results to your projects.`,
      }]);
      // Set follow-up suggestions from the external task's suggested next tasks
      if (externalTask.outputs.suggestedNextTasks?.length) {
        const suggestions = externalTask.outputs.suggestedNextTasks
          .map(id => CONSUMER_TASK_LIBRARY.find(t => t.id === id) || CONSUMER_TASK_LIBRARY.find(t => t.id === id.replace("ext-", "")))
          .filter(Boolean) as ConsumerTask[];
        if (suggestions.length > 0) setFollowUpSuggestions(suggestions);
      }
    };

    return (
      <div className="max-w-xl mx-auto py-12 px-4 animate-slide-up">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                {(() => { const Icon = resolveIcon(externalTask.icon); return <Icon className="w-5 h-5 text-primary" />; })()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-foreground">{externalTask.label}</h1>
                  <Badge variant="secondary" className="text-[10px]">
                    <ExternalLink className="w-3 h-3 mr-1" /> External Tool
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">Powered by {externalTask.integration.sourceProject}</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-2">{externalTask.description}</p>
          </div>

          {externalTask.details?.features && (
            <>
              <Separator />
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">What you'll get</p>
                <div className="grid gap-2">
                  {externalTask.details.features.slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium">{f.name}</span>
                        <span className="text-muted-foreground"> — {f.detail}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <Separator />

          <div className="space-y-4">
            <p className="text-sm font-medium text-foreground">Configure before launch:</p>

            {extInputs.required.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label className="text-sm font-medium text-foreground">
                  {field.label} <span className="text-destructive">*</span>
                </Label>
                {field.type === "textarea" ? (
                  <Textarea
                    value={prelaunchAnswers[field.key] || ""}
                    onChange={(e) => setPrelaunchAnswers(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="bg-background"
                    rows={3}
                  />
                ) : (
                  <Input
                    type={field.type === "url" ? "url" : "text"}
                    value={prelaunchAnswers[field.key] || ""}
                    onChange={(e) => setPrelaunchAnswers(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="bg-background"
                  />
                )}
              </div>
            ))}

            {extInputs.optional?.map((field) => (
              <div key={field.key} className="space-y-2">
                <Label className="text-sm text-muted-foreground">{field.label}</Label>
                {field.type === "textarea" ? (
                  <Textarea
                    value={prelaunchAnswers[field.key] || ""}
                    onChange={(e) => setPrelaunchAnswers(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="bg-background"
                    rows={2}
                  />
                ) : (
                  <Input
                    type={field.type === "url" ? "url" : "text"}
                    value={prelaunchAnswers[field.key] || ""}
                    onChange={(e) => setPrelaunchAnswers(prev => ({ ...prev, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    className="bg-background"
                  />
                )}
              </div>
            ))}
          </div>

          <Button onClick={handleLaunchExternal} className="w-full gap-2" size="lg">
            <ExternalLink className="w-4 h-4" /> Launch {externalTask.label}
          </Button>

          {externalTask.outputs.chainable && (
            <p className="text-xs text-center text-muted-foreground">
              After using this tool, you can chain follow-up tasks like {externalTask.outputs.suggestedNextTasks?.slice(0, 2).map(id => {
                const t = CONSUMER_TASK_LIBRARY.find(t => t.id === id);
                return t?.label;
              }).filter(Boolean).join(", ") || "email follow-ups"}.
            </p>
          )}
        </motion.div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // PRELAUNCH GATE — collect required info before showing workspace
  // ═══════════════════════════════════════════════════════════
  if (!prelaunchDone && !creationId) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 animate-slide-up">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <h1 className="text-xl font-bold text-foreground">{workspaceLabel}</h1>
            </div>
            <p className="text-sm text-muted-foreground">{workspaceDescription}</p>
          </div>

          <Separator />

          <div className="space-y-4">
            <p className="text-sm font-medium text-foreground">Before we start, tell me a bit about what you need:</p>

            {/* Required field */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-foreground">
                {prelaunchConfig.requiredLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={prelaunchIntent}
                onChange={(e) => setPrelaunchIntent(e.target.value)}
                placeholder={prelaunchConfig.requiredPlaceholder}
                className="bg-background"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && prelaunchConfig.questions.length === 0) {
                    handleStartTaskBuilder();
                  }
                }}
              />
            </div>

            {/* Optional questions */}
            {prelaunchConfig.questions.map((q, i) => (
              <div key={i} className="space-y-2">
                <Label className="text-sm text-muted-foreground">{q.label}</Label>
                <Input
                  value={prelaunchAnswers[q.label] || ""}
                  onChange={(e) => setPrelaunchAnswers(prev => ({ ...prev, [q.label]: e.target.value }))}
                  placeholder={q.placeholder}
                  className="bg-background"
                />
              </div>
            ))}
          </div>

          <Button onClick={handleStartTaskBuilder} disabled={generatingSteps} className="w-full gap-2" size="lg">
            {generatingSteps ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Building your task plan…
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4" /> Continue to Task Builder
              </>
            )}
          </Button>
        </motion.div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  // PLAN PREVIEW GATE — "Here's my approach" before generating
  // ═══════════════════════════════════════════════════════════
  if (showPlanPreview && planPreview && !creationId) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 animate-slide-up">
        <Button variant="ghost" size="sm" onClick={handleRejectPlan} className="gap-1.5 mb-6">
          <ArrowLeft className="w-4 h-4" /> Adjust Brief
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-primary/30 bg-card p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Here's My Approach</h1>
                <p className="text-xs text-muted-foreground">Review before I build your task plan</p>
              </div>
            </div>
          </div>

          {/* Approach summary */}
          <div className="rounded-xl border border-border bg-background/50 p-4 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Strategy</p>
            <p className="text-sm text-foreground leading-relaxed">{planPreview.approach}</p>
          </div>

          {/* Dimensions */}
          {planPreview.dimensions.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Focus Areas</p>
              <div className="flex flex-wrap gap-2">
                {planPreview.dimensions.map((dim, i) => (
                  <Badge key={i} variant="secondary" className="text-xs py-1 px-3">
                    {dim}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Verification criteria */}
          {planPreview.verificationCriteria.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quality Checks</p>
              <div className="space-y-2">
                {planPreview.verificationCriteria.map((criterion, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground/80">{criterion}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Steps preview */}
          {steps.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Planned Steps ({steps.length})</p>
              <div className="space-y-1.5">
                {steps.map((step, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm">
                    <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary shrink-0 mt-0.5">
                      {i + 1}
                    </div>
                    <span className="text-foreground/80 leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className="flex gap-3">
            <Button variant="outline" onClick={handleRejectPlan} className="flex-1 gap-2">
              <ArrowLeft className="w-4 h-4" /> Adjust
            </Button>
            <Button onClick={handleApprovePlan} className="flex-1 gap-2">
              <Play className="w-4 h-4" /> Looks Good — Build It
            </Button>
          </div>
        </motion.div>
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
        <Button variant="ghost" size="sm" onClick={() => {
          if (prelaunchDone && !creationId) {
            // Go back to prelaunch gate instead of navigating away
            setPrelaunchDone(false);
          } else {
            navigate("/dashboard");
          }
        }} className="gap-1.5">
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

            <DndContext
              sensors={dndSensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={stepIdList} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  <AnimatePresence mode="popLayout">
                    {steps.map((step, i) => (
                      <SortableStep
                        key={stepIdList[i]}
                        id={stepIdList[i]}
                        index={i}
                        step={step}
                        isEditing={editingStep === i}
                        editValue={editValue}
                        isFocused={focusedStep === i}
                        isAuto={autoSteps[i] ?? false}
                        onEditChange={setEditValue}
                        onSaveEdit={saveStepEdit}
                        onStartEdit={() => handleEditStep(i)}
                        onRemove={() => removeStep(i)}
                        onToggleFocus={() => handleStepFocus(i)}
                        onToggleAuto={() => toggleAutoStep(i)}
                        onExpand={() => setExpandedStepIndex(i)}
                        onInsertAbove={() => insertStep(i)}
                        onInsertBelow={() => insertStep(i + 1)}
                        onClick={() => {
                          if (steps[i].length > 120) {
                            setExpandedStepIndex(i);
                          } else if (focusedStep === i) {
                            setFocusedStep(null);
                          } else {
                            handleStepFocus(i);
                          }
                        }}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              </SortableContext>
            </DndContext>

            <Button
              variant="ghost"
              size="sm"
              onClick={addStep}
              className="mt-3 w-full text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <Plus className="w-3 h-3" /> Add a step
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
                    Refine Step {focusedStep + 1}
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
                  <Badge variant="outline" className="text-[10px] ml-auto">Click a step to refine it</Badge>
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

      {/* ═══ TASK ARTIFACT — shows after Run Task completes ═══ */}
      {taskArtifact && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <Separator />
          <div className="rounded-2xl border border-primary/30 bg-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-foreground">Deliverable: {workspaceLabel}</h2>
                  <p className="text-xs text-muted-foreground">Generated just now • {steps.length} steps executed</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => {
                  navigator.clipboard.writeText(taskArtifact);
                  toast.success("Copied to clipboard");
                }}>
                  <Share2 className="w-3.5 h-3.5" /> Copy
                </Button>
                <Link to="/creations">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5" /> My Creations
                  </Button>
                </Link>
              </div>
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none rounded-xl border border-border bg-background/50 p-5 max-h-[500px] overflow-y-auto">
              <ReactMarkdown>{taskArtifact}</ReactMarkdown>
            </div>
            <ContextualNudge surface="task-workspace-complete" trigger="post_action" className="mt-4" />
          </div>

          {/* ═══ FOLLOW-UP SUGGESTIONS ═══ */}
          {followUpSuggestions.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Link2 className="w-4 h-4 text-primary" /> Chain a follow-up task
              </h3>
              <p className="text-xs text-muted-foreground">
                Continue the workflow by adding a related task. Your outputs carry forward automatically.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {followUpSuggestions.map((task) => {
                  const Icon = resolveIcon(task.icon);
                  return (
                    <Link
                      key={task.id}
                      to={`/task-workspace?task=${encodeURIComponent(task.id)}`}
                      className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 hover:bg-primary/5 transition-all group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                          <Icon className="w-4 h-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{task.label}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{task.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium">
                        Chain this task <ChevronRight className="w-3 h-3" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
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
              <MessageCircle className="w-3 h-3 mr-1.5" /> Refine this step
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
