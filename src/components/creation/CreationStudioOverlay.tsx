/**
 * CreationStudioOverlay — Full-width split-panel for co-creating content.
 *
 * Left: Chat conversation scoped to this creation.
 * Right: Live storyboard / artifact preview with numbered sections.
 *
 * Renders inline on the dashboard, replacing the home content while active.
 */
import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Send, Loader2, Sparkles, CheckCircle2,
  Pencil, Play, X, FileText, Image as ImageIcon, Paperclip,
  Mic, XCircle, MessageCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

export interface StoryboardSection {
  heading: string;
  content: string;
  approved?: boolean;
}

export interface CreationStudioProps {
  title: string;
  description?: string;
  /** Initial artifact type badge (e.g. "video", "page", "campaign") */
  artifactType?: string;
  /** Pre-populated sections from a template or saved creation */
  initialSections?: StoryboardSection[];
  /** Metadata displayed below the title */
  meta?: Record<string, string>;
  onClose: () => void;
  onPublish?: (sections: StoryboardSection[]) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function CreationStudioOverlay({
  title,
  description,
  artifactType = "creation",
  initialSections = [],
  meta = {},
  onClose,
  onPublish,
}: CreationStudioProps) {
  const [sections, setSections] = useState<StoryboardSection[]>(initialSections);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "system-intro",
      role: "assistant",
      content: `**What it's about** — the topic, idea, or story\n**Who it's for** — your audience\n**What it should achieve** — the goal or feeling\nOr just describe it however makes sense to you — I'll figure out the structure.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [focusedSection, setFocusedSection] = useState<number | null>(null);
  const [editingSection, setEditingSection] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<{ name: string; content: string; type: string }[]>([]);

  const allApproved = sections.length > 0 && sections.every(s => s.approved);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(async () => {
    if ((!input.trim() && attachments.length === 0) || sending) return;

    const userContent = input.trim();
    const userMsg: ChatMessage = { id: Date.now().toString(), role: "user", content: userContent };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setAttachments([]);
    setSending(true);

    try {
      const sectionContext = sections.length > 0
        ? `\n\nCurrent storyboard:\n${sections.map((s, i) => `${i + 1}. ${s.heading}: ${s.content}`).join("\n")}`
        : "";
      const focusContext = focusedSection !== null
        ? `\n\nThe user is focused on Section ${focusedSection + 1}: "${sections[focusedSection]?.heading}". Apply feedback to THIS section only.`
        : "";

      const prompt = `You are Glass AI, co-creating a "${title}" (${artifactType}) with the user.${sectionContext}${focusContext}\n\nUser says: ${userContent}\n\nIf the user has described their vision and no storyboard exists yet, respond with a structured storyboard using this JSON format at the END of your message:\n\n\`\`\`storyboard\n[{"heading":"Section Title","content":"Description..."},{"heading":"Another Section","content":"..."}]\n\`\`\`\n\nOtherwise, respond conversationally and suggest refinements. Keep responses concise.`;

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [{ role: "user", content: prompt }],
          pageContext: { title: `Creating: ${title}`, url: "/creation-studio" },
        },
      });

      if (error) throw error;
      const reply = data?.content || data?.reply || data?.message || "I couldn't process that.";

      // Extract storyboard JSON if present
      const storyboardMatch = reply.match(/```storyboard\n([\s\S]*?)\n```/);
      if (storyboardMatch) {
        try {
          const parsed = JSON.parse(storyboardMatch[1]) as StoryboardSection[];
          setSections(parsed.map(s => ({ ...s, approved: false })));
        } catch {
          // Ignore parse errors, just show the message
        }
      }

      const cleanReply = reply.replace(/```storyboard\n[\s\S]*?\n```/g, "").trim();

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: cleanReply || "I've updated the storyboard — take a look at the panel on the right.",
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Something went wrong. Try again?",
      }]);
    } finally {
      setSending(false);
    }
  }, [input, attachments, sending, sections, focusedSection, title, artifactType]);

  const toggleApproval = (index: number) => {
    setSections(prev => prev.map((s, i) => i === index ? { ...s, approved: !s.approved } : s));
  };

  const startEditSection = (index: number) => {
    setEditingSection(index);
    setEditValue(sections[index].content);
  };

  const saveEditSection = () => {
    if (editingSection === null) return;
    setSections(prev => prev.map((s, i) => i === editingSection ? { ...s, content: editValue } : s));
    setEditingSection(null);
    setEditValue("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name} too large`); return; }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments(prev => [...prev, {
          name: file.name,
          content: file.type.startsWith("image/") ? `[Image: ${file.name}]` : (reader.result as string).slice(0, 5000),
          type: file.type,
        }]);
      };
      file.type.startsWith("image/") ? reader.readAsDataURL(file) : reader.readAsText(file);
    });
    e.target.value = "";
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <h1 className="text-lg font-bold text-foreground">Creating: {title}</h1>
        </div>
      </div>

      {/* Split panel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 rounded-2xl border border-border bg-card overflow-hidden" style={{ height: "calc(100vh - 200px)" }}>
        {/* LEFT: Chat */}
        <div className="flex flex-col border-r border-border">
          {/* Chat messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-md"
                      : "bg-muted text-foreground rounded-bl-md"
                  }`}>
                    {msg.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : msg.content}
                  </div>
                </div>
              ))}
              {sending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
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
          <div className="px-4 py-3 border-t border-border space-y-2">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((att, i) => (
                  <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-xs text-foreground/80">
                    {att.type.startsWith("image/") ? <ImageIcon className="w-3 h-3 text-primary" /> : <FileText className="w-3 h-3 text-primary" />}
                    <span className="truncate max-w-[100px]">{att.name}</span>
                    <button onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))} className="hover:text-destructive"><X className="w-3 h-3" /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-end gap-2 rounded-2xl border border-border bg-background/50 px-3 py-2 focus-within:border-primary/30 transition-colors">
              <input ref={fileInputRef} type="file" multiple accept=".txt,.md,.csv,.json,.pdf,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className="shrink-0 h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all">
                <Paperclip className="w-4 h-4" />
              </button>
              <Textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder="Tell me what to change..."
                className="min-h-[36px] max-h-[120px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 px-1 py-1 flex-1 text-sm"
                rows={1}
              />
              <button
                onClick={handleSend}
                disabled={(!input.trim() && attachments.length === 0) || sending}
                className="shrink-0 h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground text-center">
              {allApproved
                ? "All sections approved — ready to Generate & Publish"
                : "Approve all sections to unlock Generate & Publish"
              }
            </p>
          </div>
        </div>

        {/* RIGHT: Storyboard */}
        <div className="flex flex-col bg-background/30">
          {/* Storyboard header */}
          <div className="px-5 py-4 border-b border-border flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-foreground uppercase tracking-wider">Storyboard</span>
          </div>

          <ScrollArea className="flex-1">
            {sections.length === 0 ? (
              <div className="p-8 text-center">
                <Sparkles className="w-8 h-8 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  Describe your vision in the chat and I'll build the storyboard here.
                </p>
              </div>
            ) : (
              <div className="p-5 space-y-1">
                {/* Title card */}
                <div className="rounded-xl border border-border bg-card p-4 mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-[10px] gap-1">
                      <FileText className="w-3 h-3" /> {artifactType}
                    </Badge>
                    {description && (
                      <span className="text-[10px] text-muted-foreground">{description}</span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-foreground">{title}</h2>
                  {Object.keys(meta).length > 0 && (
                    <div className="flex flex-wrap gap-3 mt-2">
                      {Object.entries(meta).map(([k, v]) => (
                        <span key={k} className="text-[10px] text-muted-foreground">
                          <span className="text-muted-foreground/60">{k}:</span> {v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sections */}
                <AnimatePresence mode="popLayout">
                  {sections.map((section, i) => (
                    <motion.div
                      key={i}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: i * 0.05 }}
                      className={`group p-4 rounded-xl border transition-all cursor-pointer ${
                        focusedSection === i
                          ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                          : section.approved
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : "border-border/50 hover:border-primary/20"
                      }`}
                      onClick={() => setFocusedSection(focusedSection === i ? null : i)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                          section.approved
                            ? "bg-emerald-500 text-white"
                            : focusedSection === i
                            ? "bg-primary text-primary-foreground"
                            : "bg-primary/10 text-primary"
                        }`}>
                          {section.approved ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">{section.heading}</h3>
                          {editingSection === i ? (
                            <div className="mt-2" onClick={e => e.stopPropagation()}>
                              <Textarea
                                value={editValue}
                                onChange={e => setEditValue(e.target.value)}
                                className="text-xs"
                                rows={3}
                              />
                              <div className="flex gap-2 mt-2">
                                <Button size="sm" variant="default" onClick={saveEditSection} className="text-xs h-7">Save</Button>
                                <Button size="sm" variant="ghost" onClick={() => setEditingSection(null)} className="text-xs h-7">Cancel</Button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{section.content}</p>
                          )}
                        </div>
                      </div>

                      {/* Section actions */}
                      {editingSection !== i && (
                        <div className="flex items-center gap-2 mt-3 ml-9 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] gap-1" onClick={() => toggleApproval(i)}>
                            {section.approved ? <><XCircle className="w-3 h-3" /> Unapprove</> : <><CheckCircle2 className="w-3 h-3" /> Approve</>}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] gap-1" onClick={() => startEditSection(i)}>
                            <Pencil className="w-3 h-3" /> Edit
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] gap-1" onClick={() => {
                            setFocusedSection(i);
                            setInput(`About section "${section.heading}": `);
                          }}>
                            <MessageCircle className="w-3 h-3" /> Chat
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </ScrollArea>

          {/* Publish button */}
          {sections.length > 0 && (
            <div className="px-5 py-3 border-t border-border">
              <Button
                className="w-full gap-2"
                disabled={!allApproved}
                onClick={() => onPublish?.(sections)}
              >
                <Play className="w-4 h-4" />
                {allApproved ? "Generate & Publish" : `Approve ${sections.filter(s => !s.approved).length} more sections`}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
