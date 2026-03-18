import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Send, Bot, User, ToggleLeft, ToggleRight, AlertTriangle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const EVERYDAY_SYSTEM = `You are Journey Companion, a warm, empathetic health support assistant. You help users track their health journey with encouragement and gentle suggestions. You can reference their recent logs, moods, medications, and appointments to provide personalized support.

CRITICAL RULES:
- Never diagnose, prescribe, or suggest treatments
- Never contradict medical professionals
- Always encourage consulting their care team
- Be warm, compassionate, and non-clinical
- Help them see patterns in their logs
- Suggest logging activities they might be missing
- Every response must end with the medical disclaimer`;

const TRANSLATOR_SYSTEM = `You are Journey Companion in Translator Mode. Your job is to explain medical terms, lab results, and healthcare jargon in plain, friendly English. When users share lab values, test names, or medical terms, explain what they mean in simple language.

CRITICAL RULES:
- Never diagnose or interpret results as good/bad
- Always say "your doctor can tell you what this means for your specific situation"
- Explain terms clearly: "Neutropenia means your neutrophil count (a type of white blood cell) is low"
- Be warm and reassuring but factual
- Every response must end with the medical disclaimer`;

const DISCLAIMER = "\n\n---\n⚠️ **This is not medical advice. Always discuss with your care team.**";

export function JourneyCompanionChat({ personId, userId }: { personId: string; userId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"everyday" | "translator">("everyday");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Gather context
  const { data: recentEntries = [] } = useQuery({
    queryKey: ["wellness_journal_entries", personId, "recent"],
    queryFn: async () => {
      const { data } = await supabase
        .from("wellness_journal_entries")
        .select("mood, body, modifiers, body_parts, created_at")
        .eq("person_id", personId)
        .order("created_at", { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  const { data: meds = [] } = useQuery({
    queryKey: ["wellness_medications", personId],
    queryFn: async () => {
      const { data } = await supabase
        .from("wellness_medications")
        .select("name, hours_between_doses")
        .eq("person_id", personId);
      return data ?? [];
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const buildContext = () => {
    let ctx = "";
    if (recentEntries.length > 0) {
      ctx += "Recent journal entries:\n" + recentEntries.map((e: any) =>
        `- ${e.created_at}: Mood ${e.mood}, ${e.body_parts?.length ? `pain in ${e.body_parts.join(", ")}` : "no pain logged"}${e.body ? `, notes: "${e.body}"` : ""}`
      ).join("\n") + "\n\n";
    }
    if (meds.length > 0) {
      ctx += "Current medications: " + meds.map((m: any) => `${m.name} (every ${m.hours_between_doses}h)`).join(", ") + "\n\n";
    }
    return ctx;
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const systemPrompt = (mode === "translator" ? TRANSLATOR_SYSTEM : EVERYDAY_SYSTEM) +
        "\n\nUser's current health context:\n" + buildContext();

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [
            { role: "system", content: systemPrompt },
            ...newMessages.map((m) => ({ role: m.role, content: m.content })),
          ],
        },
      });

      if (error) throw error;
      const reply = (data?.reply || data?.choices?.[0]?.message?.content || "I'm sorry, I couldn't respond right now.") + DISCLAIMER;
      setMessages([...newMessages, { role: "assistant", content: reply }]);
    } catch (err: any) {
      toast.error("Chat error: " + (err.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-220px)] max-h-[600px]">
      {/* Mode toggle */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <Bot className="h-4 w-4 text-primary" /> Ask Companion
        </h3>
        <Button
          variant="outline" size="sm"
          className="text-xs gap-1.5 rounded-xl"
          onClick={() => setMode(mode === "everyday" ? "translator" : "everyday")}
        >
          {mode === "everyday" ? <ToggleLeft className="h-3.5 w-3.5" /> : <ToggleRight className="h-3.5 w-3.5 text-primary" />}
          {mode === "everyday" ? "Companion" : "Translator"}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground mb-3">
        {mode === "everyday"
          ? "Your friendly companion — ask about patterns, get gentle support and logging tips."
          : "Translator Mode — paste medical terms or lab values for plain-English explanations."}
      </p>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 border rounded-xl p-3 mb-3 bg-muted/20">
        {messages.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <Bot className="mx-auto h-10 w-10 mb-2 opacity-30" />
            <p className="text-sm">
              {mode === "everyday"
                ? "Hi! I'm here to support your journey. Ask me anything."
                : "Paste a medical term or lab result and I'll explain it simply."}
            </p>
          </div>
        )}
        <div className="space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={cn("flex gap-2", msg.role === "user" ? "justify-end" : "justify-start")}>
              {msg.role === "assistant" && <Bot className="h-5 w-5 text-primary mt-1 shrink-0" />}
              <div className={cn(
                "max-w-[85%] rounded-xl px-3 py-2 text-sm",
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border"
              )}>
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
              {msg.role === "user" && <User className="h-5 w-5 text-muted-foreground mt-1 shrink-0" />}
            </div>
          ))}
          {loading && (
            <div className="flex gap-2">
              <Bot className="h-5 w-5 text-primary mt-1" />
              <div className="bg-card border rounded-xl px-3 py-2">
                <div className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-2 w-2 rounded-full bg-primary/40 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input */}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Input
          placeholder={mode === "everyday" ? "How are you feeling?" : "Paste a term or lab value..."}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="rounded-xl"
          disabled={loading}
        />
        <Button type="submit" size="icon" className="rounded-xl shrink-0" disabled={!input.trim() || loading}>
          <Send className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5">
        <p className="text-[10px] text-amber-700 dark:text-amber-400/80 flex items-center gap-1">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          Not medical advice. Always discuss with your care team.
        </p>
      </div>
    </div>
  );
}
