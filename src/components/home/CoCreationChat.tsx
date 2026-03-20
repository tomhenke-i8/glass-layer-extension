/**
 * CoCreationChat — Unified conversational co-creation flow.
 * 
 * Instead of a rigid wizard, the user describes their vision in a chat.
 * Glass proposes a structured plan (scenes/sections/outline), the user
 * iterates, and an artifact (storyboard, outline, etc.) builds in a panel.
 * 
 * Works for any creation type: video, presentation, campaign, page, music, etc.
 */
import { useState, useRef, useEffect, useCallback } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Sparkles, Loader2, ArrowLeft, Eye, Rocket,
  ChevronRight, RotateCcw, Film, Music, Image, FileText,
  BookOpen, Layout, MessageCircle, Check, Pencil, Plus,
  Trash2, GripVertical, Copy, ExternalLink, Share2,
  Crown, Zap, Paperclip
} from "lucide-react";
import ChatAttachButton from "@/components/ChatAttachButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { useCascade } from "@/components/AppShell";

// ── Types ──

interface ArtifactSection {
  id: string;
  heading: string;
  content: string;
  status: "proposed" | "approved" | "editing";
}

interface CreationArtifact {
  title: string;
  type: string;
  purpose: string;
  sections: ArtifactSection[];
  style?: string;
  metadata?: Record<string, string>;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  artifact?: CreationArtifact;
  timestamp: Date;
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  video: Film,
  music: Music,
  image: Image,
  document: FileText,
  story: BookOpen,
  page: Layout,
  campaign: MessageCircle,
};

// ── System prompt for co-creation ──

function buildSystemPrompt(creationType: string) {
  return `You are Glass AI, a creative co-pilot helping users build ${creationType}s through conversation.

Your role:
1. UNDERSTAND their vision — ask about purpose, audience, goals, and tone
2. PROPOSE a structured plan — break it into sections/scenes/steps
3. ITERATE — refine each section based on their feedback
4. FINALIZE — confirm the complete artifact is ready

Rules:
- After understanding their goal, always respond with a structured artifact in JSON format wrapped in \`\`\`artifact markers
- Keep your conversational text SHORT (2-3 sentences max), let the artifact do the heavy lifting
- When proposing sections, include concrete content — don't leave blanks
- If they want changes, output the FULL updated artifact (not just the diff)
- Be opinionated — suggest what works best, but adapt to their preferences

Artifact JSON format (wrap in \`\`\`artifact and \`\`\`):
{
  "title": "Working title",
  "type": "${creationType}",
  "purpose": "What this achieves",
  "sections": [
    { "id": "s1", "heading": "Section Name", "content": "Detailed content for this section", "status": "proposed" }
  ],
  "style": "Visual/tonal style suggestion",
  "metadata": { "audience": "...", "duration": "...", "tone": "..." }
}

Start by understanding what they want to create and why. Then propose an initial structure.`;
}

// ── Parse artifact from AI response ──

function parseArtifact(text: string): { cleanText: string; artifact?: CreationArtifact } {
  const artifactMatch = text.match(/```artifact\s*([\s\S]*?)```/);
  if (!artifactMatch) return { cleanText: text };

  try {
    const artifact = JSON.parse(artifactMatch[1].trim()) as CreationArtifact;
    const cleanText = text.replace(/```artifact[\s\S]*?```/, "").trim();
    return { cleanText, artifact };
  } catch {
    return { cleanText: text };
  }
}

// ── Artifact Panel ──

function ArtifactPanel({
  artifact,
  onEditSection,
  onApproveSection,
  onApproveAll,
}: {
  artifact: CreationArtifact;
  onEditSection: (id: string, newContent: string) => void;
  onApproveSection: (id: string) => void;
  onApproveAll: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const TypeIcon = TYPE_ICONS[artifact.type] || Layout;
  const allApproved = artifact.sections.every(s => s.status === "approved");

  return (
    <div className="rounded-2xl border border-primary/20 bg-card overflow-hidden">
      {/* Artifact header */}
      <div className="bg-gradient-to-r from-primary/10 to-accent/5 p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <TypeIcon className="h-4 w-4 text-primary" />
          <Badge variant="secondary" className="text-[10px]">{artifact.type}</Badge>
          {artifact.style && (
            <Badge variant="outline" className="text-[10px]">{artifact.style}</Badge>
          )}
        </div>
        <h3 className="text-base font-bold text-foreground">{artifact.title}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{artifact.purpose}</p>
        {artifact.metadata && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {Object.entries(artifact.metadata).map(([k, v]) => (
              <span key={k} className="text-[10px] text-muted-foreground bg-muted/50 rounded px-1.5 py-0.5">
                {k}: {v}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="divide-y divide-border">
        {artifact.sections.map((section, i) => (
          <div key={section.id} className="p-4 group">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-primary bg-primary/10 rounded-md w-5 h-5 flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <h4 className="text-xs font-semibold text-foreground uppercase tracking-wide">
                  {section.heading}
                </h4>
              </div>
              <div className="flex items-center gap-1">
                {section.status === "approved" ? (
                  <Badge variant="default" className="text-[9px] gap-0.5 bg-primary/10 text-primary border-primary/20">
                    <Check className="h-2.5 w-2.5" /> Approved
                  </Badge>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => {
                        setEditingId(section.id);
                        setEditValue(section.content);
                      }}
                    >
                      <Check className="h-2.5 w-2.5 mr-0.5" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[10px] text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => onApproveSection(section.id)}
                    >
                      <Check className="h-2.5 w-2.5 mr-0.5" /> Approve
                    </Button>
                  </>
                )}
              </div>
            </div>

            {editingId === section.id ? (
              <div className="space-y-2">
                <Textarea
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  rows={3}
                  className="text-sm resize-none"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      onEditSection(section.id, editValue);
                      setEditingId(null);
                    }}
                  >
                    Save
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground leading-relaxed">{section.content}</p>
            )}
          </div>
        ))}
      </div>

      {/* Approve all / Generate */}
      {!allApproved && (
        <div className="p-3 border-t border-border bg-muted/30">
          <Button
            size="sm"
            variant="outline"
            className="w-full text-xs gap-1.5"
            onClick={onApproveAll}
          >
            <Check className="h-3 w-3" /> Approve all sections
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Main Component ──

interface CoCreationChatProps {
  creationType: string;
  creationLabel: string;
  onComplete: (artifact: CreationArtifact) => void;
  onCancel: () => void;
}

export default function CoCreationChat({
  creationType,
  creationLabel,
  onCancel,
  onComplete,
}: CoCreationChatProps) {
  const { user } = useAuth();
  const { triggerCascade } = useCascade();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentArtifact, setCurrentArtifact] = useState<CreationArtifact | null>(null);
  const [launching, setLaunching] = useState(false);
  const [launchResult, setLaunchResult] = useState<{ slug: string; tier: string; model: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const conversationRef = useRef<{ role: string; content: string }[]>([]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initial greeting
  useEffect(() => {
    const greeting: ChatMessage = {
      id: "greeting",
      role: "assistant",
      content: `What's your vision for this ${creationLabel.toLowerCase()}? Tell me:\n\n- **What it's about** — the topic, idea, or story\n- **Who it's for** — your audience\n- **What it should achieve** — the goal or feeling\n\nOr just describe it however makes sense to you — I'll figure out the structure.`,
      timestamp: new Date(),
    };
    setMessages([greeting]);
    conversationRef.current = [
      { role: "system", content: buildSystemPrompt(creationType) },
    ];
  }, [creationType, creationLabel]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    // Include current artifact state for context
    const artifactContext = currentArtifact
      ? `\n\n[Current artifact state: ${JSON.stringify(currentArtifact)}]`
      : "";

    conversationRef.current.push({ role: "user", content: text + artifactContext });

    try {
      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: conversationRef.current,
          context: `Co-creating a ${creationType}. User is in the co-creation flow.`,
          pageUrl: "/creations",
        },
      });

      if (error) throw error;

      const rawReply = data?.content || data?.reply || data?.message || "I'm having trouble responding. Try again?";
      const { cleanText, artifact } = parseArtifact(rawReply);

      if (artifact) {
        setCurrentArtifact(artifact);
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: cleanText || "Here's what I've put together — check the storyboard panel and let me know what to adjust.",
        artifact,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      conversationRef.current.push({ role: "assistant", content: rawReply });
    } catch (err: any) {
      toast.error("Failed to get AI response");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, currentArtifact, creationType]);

  const handleEditSection = useCallback((sectionId: string, newContent: string) => {
    setCurrentArtifact(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map(s =>
          s.id === sectionId ? { ...s, content: newContent, status: "approved" as const } : s
        ),
      };
    });
  }, []);

  const handleApproveSection = useCallback((sectionId: string) => {
    setCurrentArtifact(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map(s =>
          s.id === sectionId ? { ...s, status: "approved" as const } : s
        ),
      };
    });
  }, []);

  const handleApproveAll = useCallback(() => {
    setCurrentArtifact(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: prev.sections.map(s => ({ ...s, status: "approved" as const })),
      };
    });
  }, []);

  const handleLaunch = async () => {
    if (!currentArtifact || !user) return;
    setLaunching(true);

    try {
      toast.info("Generating your live page with AI — this takes ~15 seconds…", { duration: 12000 });

      const { data, error } = await supabase.functions.invoke("generate-micro-site", {
        body: {
          template_id: currentArtifact.type,
          template_name: currentArtifact.title,
          answers: currentArtifact.metadata || {},
          preview: {
            title: currentArtifact.title,
            subtitle: currentArtifact.purpose,
            style: currentArtifact.style || "elegant",
            suggestedColors: "modern gradient",
            sections: currentArtifact.sections.map(s => ({
              heading: s.heading,
              content: s.content,
            })),
          },
          capabilities: [],
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setLaunchResult({
        slug: data.slug,
        tier: data.tier || "free",
        model: data.model || "unknown",
      });

      toast.success("Your page is live! 🚀");
      triggerCascade("first_creation");
      triggerCascade("first_microsite");
      // Type-specific cascades
      if (currentArtifact.type === "event" || currentArtifact.type === "page") triggerCascade("created_event");
      if (currentArtifact.type === "campaign" || currentArtifact.type === "announcement") triggerCascade("created_announcement");
      onComplete(currentArtifact);
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate page. Try again!");
    } finally {
      setLaunching(false);
    }
  };

  const allApproved = currentArtifact?.sections.every(s => s.status === "approved");
  const TypeIcon = TYPE_ICONS[creationType] || Layout;

  return (
    <div className="flex flex-col h-[75vh] max-h-[700px]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={onCancel}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <TypeIcon className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Creating: {creationLabel}</span>
        </div>
        {launchResult ? (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-[10px] gap-1">
              <Zap className="h-2.5 w-2.5" />
              {launchResult.tier === "free" ? "Standard" : launchResult.tier} quality
            </Badge>
            <Button
              size="sm"
              variant="outline"
              className="gap-1 text-xs"
              onClick={() => window.open(`/s/${launchResult.slug}`, "_blank")}
            >
              <ExternalLink className="h-3 w-3" /> View page
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 w-8 p-0"
              onClick={() => {
                navigator.clipboard.writeText(`${getPublicOrigin()}/s/${launchResult.slug}`);
                toast.success("Link copied!");
              }}
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        ) : currentArtifact && allApproved ? (
          <Button size="sm" className="gap-1.5 text-xs" onClick={handleLaunch} disabled={launching}>
            {launching ? (
              <><Loader2 className="h-3 w-3 animate-spin" /> Generating...</>
            ) : (
              <><Rocket className="h-3 w-3" /> Generate &amp; Publish</>
            )}
          </Button>
        ) : null}
      </div>

      {/* Tier upgrade nudge */}
      {launchResult && launchResult.tier === "free" && (
        <div className="px-4 py-2 bg-primary/5 border-b border-primary/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Crown className="h-3.5 w-3.5 text-primary" />
            <span>This was generated with <strong className="text-foreground">Standard</strong> quality.</span>
          </div>
          <Button size="sm" variant="ghost" className="text-xs text-primary gap-1 h-7" onClick={() => window.location.href = "/plans"}>
            <Sparkles className="h-3 w-3" /> Upgrade for Pro quality
          </Button>
        </div>
      )}

      {/* Content area — chat + artifact side by side on larger screens */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat column */}
        <div className={`flex flex-col ${currentArtifact ? "w-full md:w-1/2" : "w-full"} transition-all`}>
          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-muted/60 text-foreground rounded-bl-md border border-border/50"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 [&>p:last-child]:mb-0">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </div>
                </motion.div>
              ))}

              {isLoading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="bg-muted/60 rounded-2xl rounded-bl-md px-4 py-3 border border-border/50">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Thinking...
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-3 border-t border-border shrink-0">
            {/* Helper text when no messages sent yet */}
            {messages.length <= 1 && !currentArtifact && (
              <div className="text-center mb-3 px-2">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tell me what you're making and why — I'll build the plan, you shape it, and we'll bring it to life together.
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <ChatAttachButton attachedFile={null} onFileAttach={() => {}} className="self-end" />
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={currentArtifact ? "Tell me what to change..." : "What are you creating and what should it achieve?"}
                rows={2}
                className="resize-none text-sm flex-1"
              />
              <Button
                size="sm"
                className="h-auto px-3 self-end"
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            {currentArtifact && !allApproved && (
              <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                Approve all sections in the storyboard to unlock Generate &amp; Publish
              </p>
            )}
          </div>
        </div>

        {/* Artifact panel — slides in when artifact exists */}
        <AnimatePresence>
          {currentArtifact && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "50%", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="hidden md:block border-l border-border overflow-y-auto"
            >
              <div className="p-4">
                <div className="flex items-center gap-1.5 mb-3">
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Storyboard</span>
                </div>
                <ArtifactPanel
                  artifact={currentArtifact}
                  onEditSection={handleEditSection}
                  onApproveSection={handleApproveSection}
                  onApproveAll={handleApproveAll}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile artifact view — shown below chat on small screens */}
      {currentArtifact && (
        <div className="md:hidden border-t border-border p-4 max-h-[40vh] overflow-y-auto">
          <div className="flex items-center gap-1.5 mb-3">
            <Eye className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Storyboard</span>
          </div>
          <ArtifactPanel
            artifact={currentArtifact}
            onEditSection={handleEditSection}
            onApproveSection={handleApproveSection}
            onApproveAll={handleApproveAll}
          />
          {allApproved && (
            <Button
              size="sm"
              className="w-full mt-3 gap-1.5"
              onClick={handleLaunch}
              disabled={launching}
            >
              {launching ? (
                <><Loader2 className="h-3 w-3 animate-spin" /> Generating...</>
              ) : (
                <><Rocket className="h-3 w-3" /> Generate &amp; Publish</>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
