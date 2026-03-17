/**
 * AgentBuilderChat — Conversational meta-agent specification system.
 * 
 * Users describe what they want an agent to do in natural language.
 * The AI asks clarifying questions (trigger, steps, constraints, trust level),
 * builds up a structured agent spec, previews it, and deploys it as a
 * reusable task profile or one-shot agent run.
 * 
 * This is the "Lovable-as-a-Service" pattern applied to agent creation:
 * conversation → spec → preview → deploy.
 */
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, Loader2, Sparkles, Rocket, Save,
  Play, ArrowLeft, Wand2, Globe, Clock, Shield, Zap
} from "lucide-react";
import ChatAttachButton from "@/components/ChatAttachButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// ── Types ──

interface BuilderMessage {
  id: string;
  role: "user" | "assistant" | "spec-preview";
  content: string;
  timestamp: Date;
  specData?: AgentSpec;
}

export interface AgentSpec {
  name: string;
  description: string;
  triggerType: "manual" | "schedule" | "url_match" | "always";
  triggerConfig: string;
  steps: AgentSpecStep[];
  skills: string[];
  consentTier: "manual" | "confirm" | "auto";
  estimatedTime: string;
  domainPatterns: string[];
}

interface AgentSpecStep {
  action: string;
  skill: string;
  description: string;
  riskLevel: "low" | "medium" | "high";
}

// ── System prompt for the builder AI ──

const BUILDER_SYSTEM_PROMPT = `You are Glass AI's Agent Builder — a conversational co-designer that helps users create custom autonomous agents.

Your job: Ask smart clarifying questions to understand what the user wants their agent to do, then build a structured specification.

CONVERSATION FLOW:
1. Understand the GOAL — what outcome does the user want?
2. Understand the TRIGGER — when should this agent activate? (manual, scheduled, when visiting a URL, always-on)
3. Understand the STEPS — what actions should the agent take?
4. Understand CONSTRAINTS — what should it NOT do? What sites/data is off-limits?
5. Understand TRUST LEVEL — should every action require approval, or can some auto-execute?

RULES:
- Ask ONE question at a time
- Be conversational and encouraging, not robotic
- After 3-5 exchanges, you should have enough to propose a spec
- When ready, output EXACTLY this JSON block (and nothing else after it):

\`\`\`agent-spec
{
  "name": "Agent Name",
  "description": "What this agent does",
  "triggerType": "manual|schedule|url_match|always",
  "triggerConfig": "e.g. 'every Monday 9am' or '*.linkedin.com'",
  "steps": [
    {"action": "Step description", "skill": "skill_name", "description": "Detail", "riskLevel": "low|medium|high"}
  ],
  "skills": ["web_scrape", "email_send", "research", "analysis"],
  "consentTier": "manual|confirm|auto",
  "estimatedTime": "~5 minutes",
  "domainPatterns": ["linkedin.com"]
}
\`\`\`

Available skills: web_scrape, research, analysis, email_send, lead_scoring, social_post, document, voice_call, self_evaluation, form_fill, navigate, screenshot, data_extract`;

// ── Starter prompts ──

const STARTER_IDEAS = [
  { label: "Monitor competitors", prompt: "I want an agent that checks my competitors' websites weekly and tells me what changed" },
  { label: "Auto-respond to leads", prompt: "Build me an agent that drafts response emails when new leads come into my CRM" },
  { label: "Research assistant", prompt: "I need an agent that researches a topic and creates a summary document" },
  { label: "Social media scout", prompt: "Create an agent that finds relevant LinkedIn posts in my industry daily" },
];

// ── Component ──

interface AgentBuilderChatProps {
  onBack: () => void;
  onDeploy: (spec: AgentSpec) => void;
}

export default function AgentBuilderChat({ onBack, onDeploy }: AgentBuilderChatProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<BuilderMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hey! Let's build your custom agent together. 🛠️\n\nTell me what you'd like your agent to do — describe the outcome you want, and I'll help design it step by step.\n\nOr pick a starting point below:",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [builtSpec, setBuiltSpec] = useState<AgentSpec | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addMessage = useCallback((role: BuilderMessage["role"], content: string, specData?: AgentSpec) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role,
      content,
      timestamp: new Date(),
      specData,
    }]);
  }, []);

  // Parse spec from AI response
  const extractSpec = (text: string): { cleanText: string; spec: AgentSpec | null } => {
    const specMatch = text.match(/```agent-spec\n([\s\S]*?)```/);
    if (!specMatch) return { cleanText: text, spec: null };

    try {
      const spec = JSON.parse(specMatch[1]) as AgentSpec;
      const cleanText = text.replace(/```agent-spec[\s\S]*?```/, "").trim();
      return { cleanText, spec };
    } catch {
      return { cleanText: text, spec: null };
    }
  };

  const handleSend = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || isThinking) return;
    if (!text) setInput("");

    addMessage("user", msg);
    setIsThinking(true);

    try {
      // Build conversation history for context
      const history = messages
        .filter(m => m.role !== "spec-preview")
        .map(m => ({ role: m.role as "user" | "assistant", content: m.content }));

      history.push({ role: "user", content: msg });

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [
            { role: "system", content: BUILDER_SYSTEM_PROMPT },
            ...history,
          ],
        },
      });

      if (error) throw error;

      const reply = data?.reply || data?.message || "I'm having trouble thinking right now. Try again?";
      const { cleanText, spec } = extractSpec(reply);

      if (cleanText) {
        addMessage("assistant", cleanText);
      }

      if (spec) {
        setBuiltSpec(spec);
        addMessage("spec-preview", "Here's the agent I designed based on our conversation:", spec);
      }
    } catch (err: any) {
      addMessage("assistant", "Sorry, I ran into an issue. Let's try that again — what would you like your agent to do?");
      console.error("Builder chat error:", err);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSaveAsProfile = async (spec: AgentSpec) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("browser_task_profiles").insert([{
        user_id: user.id,
        name: spec.name,
        description: spec.description,
        trigger_type: spec.triggerType,
        domain_patterns: spec.domainPatterns.length > 0 ? spec.domainPatterns : ["*"],
        profile_config: JSON.parse(JSON.stringify({
          steps: spec.steps,
          skills: spec.skills,
          consent_tier: spec.consentTier,
          estimated_time: spec.estimatedTime,
          built_via: "conversational_builder",
        })),
        is_active: true,
      }]);
      if (error) throw error;
      toast.success(`"${spec.name}" saved as a reusable agent profile!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRunNow = (spec: AgentSpec) => {
    onDeploy(spec);
  };

  const handleRefine = () => {
    setBuiltSpec(null);
    addMessage("assistant", "No problem! What would you like to change? You can adjust the steps, trigger, trust level, or anything else.");
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Wand2 className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Agent Builder</h2>
            <p className="text-[10px] text-muted-foreground">Co-design your custom agent</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id}>
              {msg.role === "spec-preview" && msg.specData ? (
                <SpecPreviewCard
                  spec={msg.specData}
                  onRunNow={() => handleRunNow(msg.specData!)}
                  onSave={() => handleSaveAsProfile(msg.specData!)}
                  onRefine={handleRefine}
                  isSaving={isSaving}
                />
              ) : (
                <div className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
                  {msg.role === "assistant" && (
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center">
                      <Wand2 className="h-4 w-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`rounded-lg px-4 py-2.5 max-w-[85%] text-sm whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.role === "user" && (
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Thinking indicator */}
          {isThinking && (
            <div className="flex gap-3">
              <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center">
                <Wand2 className="h-4 w-4 text-primary animate-pulse" />
              </div>
              <div className="rounded-lg px-4 py-2.5 bg-muted text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Designing...
              </div>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Starter ideas (show only when just welcome message) */}
      {messages.length === 1 && (
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-2">
            {STARTER_IDEAS.map((idea) => (
              <Button
                key={idea.label}
                variant="outline"
                size="sm"
                onClick={() => handleSend(idea.prompt)}
                disabled={isThinking}
                className="text-xs h-auto py-1.5"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                {idea.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-border">
        <form
          className="flex gap-2"
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
        >
          <ChatAttachButton attachedFile={null} onFileAttach={() => {}} />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what your agent should do..."
            disabled={isThinking}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isThinking || !input.trim()}>
            {isThinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}

// ── Spec Preview Card ──

interface SpecPreviewCardProps {
  spec: AgentSpec;
  onRunNow: () => void;
  onSave: () => void;
  onRefine: () => void;
  isSaving: boolean;
}

function SpecPreviewCard({ spec, onRunNow, onSave, onRefine, isSaving }: SpecPreviewCardProps) {
  const TRIGGER_LABELS: Record<string, { icon: React.ElementType; label: string }> = {
    manual: { icon: Play, label: "Run manually" },
    schedule: { icon: Clock, label: spec.triggerConfig || "Scheduled" },
    url_match: { icon: Globe, label: spec.triggerConfig || "URL match" },
    always: { icon: Zap, label: "Always active" },
  };

  const CONSENT_LABELS: Record<string, string> = {
    manual: "Approve every action",
    confirm: "Confirm before executing",
    auto: "Auto-execute (trusted)",
  };

  const trigger = TRIGGER_LABELS[spec.triggerType] || TRIGGER_LABELS.manual;
  const TriggerIcon = trigger.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <Card className="border-primary/30 overflow-hidden">
        {/* Gradient strip */}
        <div className="h-1.5 bg-gradient-to-r from-primary via-accent to-primary" />

        <CardContent className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 flex items-center justify-center shrink-0">
              <Rocket className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-foreground">{spec.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{spec.description}</p>
            </div>
          </div>

          {/* Meta badges */}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline" className="text-[10px] gap-1 py-0.5">
              <TriggerIcon className="w-2.5 h-2.5" />
              {trigger.label}
            </Badge>
            <Badge variant="outline" className="text-[10px] gap-1 py-0.5">
              <Shield className="w-2.5 h-2.5" />
              {CONSENT_LABELS[spec.consentTier] || "Manual"}
            </Badge>
            <Badge variant="outline" className="text-[10px] gap-1 py-0.5">
              <Clock className="w-2.5 h-2.5" />
              {spec.estimatedTime}
            </Badge>
          </div>

          {/* Skills */}
          <div className="flex flex-wrap gap-1">
            {spec.skills.map(skill => (
              <Badge key={skill} variant="secondary" className="text-[10px] py-0.5 px-2">
                {skill.replace(/_/g, " ")}
              </Badge>
            ))}
          </div>

          {/* Steps */}
          <div className="space-y-1">
            {spec.steps.map((step, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-secondary/30 border border-border/30">
                <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-xs text-foreground flex-1">{step.action}</span>
                <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${
                  step.riskLevel === "low" ? "bg-primary/10 text-primary" :
                  step.riskLevel === "medium" ? "bg-accent/20 text-accent-foreground" :
                  "bg-destructive/10 text-destructive"
                }`}>
                  {step.riskLevel}
                </span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" onClick={onRunNow} className="flex-1 h-8 text-xs gap-1.5">
              <Play className="w-3.5 h-3.5" />
              Run Now
            </Button>
            <Button size="sm" variant="outline" onClick={onSave} disabled={isSaving} className="h-8 text-xs gap-1.5">
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Profile
            </Button>
            <Button size="sm" variant="ghost" onClick={onRefine} className="h-8 text-xs gap-1.5">
              <Wand2 className="w-3 h-3" />
              Refine
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
