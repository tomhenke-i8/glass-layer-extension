import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Compass, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import ChatAttachButton from "@/components/ChatAttachButton";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { parseResumeFile } from "@/lib/resume-parser";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/career-discovery-chat`;

const starterPrompts = [
  "I'm interested in product roles at AI companies",
  "I have deep domain expertise but I'm not a programmer",
  "I want to transition from my industry into tech or AI",
  "I'm interested in companies applying AI to my industry",
  "I want to start a side hustle building AI tools with my expertise",
  "I'd rather build my own AI business than work for someone else",
];

interface CareerDiscoveryChatProps {
  onComplete: (context: string) => void;
}

const CareerDiscoveryChat = ({ onComplete }: CareerDiscoveryChatProps) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isParsingAttachment, setIsParsingAttachment] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [discoveryComplete, setDiscoveryComplete] = useState(false);
  const [selectedPrompts, setSelectedPrompts] = useState<Set<string>>(new Set());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const streamChat = async (allMessages: Msg[]) => {
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ messages: allMessages }),
    });

    if (!resp.ok || !resp.body) {
      const err = await resp.json().catch(() => ({ error: "Stream failed" }));
      throw new Error(err.error || "Failed to start stream");
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantSoFar = "";
    let streamDone = false;

    while (!streamDone) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (line.startsWith(":") || line.trim() === "") continue;
        if (!line.startsWith("data: ")) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") { streamDone = true; break; }

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantSoFar += content;
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant") {
                return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
              }
              return [...prev, { role: "assistant", content: assistantSoFar }];
            });
          }
        } catch {
          textBuffer = line + "\n" + textBuffer;
          break;
        }
      }
    }

    if (assistantSoFar.includes("[DISCOVERY_COMPLETE]")) {
      setDiscoveryComplete(true);
      setMessages((prev) =>
        prev.map((m, i) =>
          i === prev.length - 1 && m.role === "assistant"
            ? { ...m, content: m.content.replace("[DISCOVERY_COMPLETE]", "").trim() }
            : m
        )
      );
    }
  };

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setIsLoading(true);

    try {
      await streamChat(updated);
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, something went wrong. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileAttach = async (file: File | null) => {
    setAttachedFile(file);
    if (!file || isLoading || isParsingAttachment) return;

    setIsParsingAttachment(true);
    try {
      const extracted = await parseResumeFile(file);
      const trimmed = extracted.trim();
      if (!trimmed) {
        throw new Error("Could not extract text from this file. Try a text-based .pdf/.docx or paste the content.");
      }

      const truncated =
        trimmed.length > 12000
          ? `${trimmed.slice(0, 12000)}\n\n[Resume truncated for discovery context.]`
          : trimmed;

      await send(`Use this resume content as context for my career discovery:\n\n${truncated}`);
      toast.success("Resume attached and added to discovery context.");
      setAttachedFile(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not process this file. Please paste the content instead.");
    } finally {
      setIsParsingAttachment(false);
    }
  };

  const handleProceed = () => {
    const fullConvo = messages
      .map((m) => `${m.role === "user" ? "Candidate" : "Pathfinder"}: ${m.content}`)
      .join("\n\n");
    onComplete(fullConvo);
  };

  return (
    <div className="flex flex-col h-[600px]">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
              <Compass className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="space-y-2">
                <p className="text-sm text-foreground font-medium">Let's start with what you're looking for</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Before we dig into the resume, I want to understand <em>you</em> — your interests, your background, and what excites you.
                  This helps me frame your experience in the most compelling way possible.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {starterPrompts.map((q) => (
                <button
                  key={q}
                  onClick={() => {
                    setSelectedPrompts((prev) => {
                      const next = new Set(prev);
                      if (next.has(q)) next.delete(q);
                      else next.add(q);
                      return next;
                    });
                  }}
                  className={`text-left text-xs p-3 rounded-lg border transition-colors ${
                    selectedPrompts.has(q)
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:border-primary/30"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
            {selectedPrompts.size > 0 && (
              <Button
                onClick={() => {
                  const combined = Array.from(selectedPrompts).join(". ");
                  setSelectedPrompts(new Set());
                  send(combined);
                }}
                className="w-full gap-2"
              >
                Start with {selectedPrompts.size} selected <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${
              msg.role === "user"
                ? "bg-primary text-primary-foreground"
                : "rounded-lg border border-border bg-card p-4"
            }`}>
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none [&_p]:text-foreground [&_p]:text-sm [&_li]:text-foreground [&_li]:text-sm [&_strong]:text-foreground [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_code]:text-primary [&_code]:bg-muted/50 [&_code]:px-1 [&_code]:rounded [&_em]:text-muted-foreground">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <p>{msg.content}</p>
              )}
            </div>
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="rounded-lg border border-border bg-card px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            </div>
          </div>
        )}
      </div>

      {discoveryComplete && (
        <div className="border-t border-border pt-4 pb-2">
          <Button onClick={handleProceed} className="w-full gap-2">
            Continue to Resume Upload <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      <div className="border-t border-border pt-4">
        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="flex gap-2"
        >
          <ChatAttachButton attachedFile={attachedFile} onFileAttach={handleFileAttach} />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tell me about your background and what you're looking for..."
            className="flex-1 bg-muted/30 border border-border rounded-lg px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors"
            disabled={isLoading || isParsingAttachment}
          />
          <Button size="icon" type="submit" disabled={!input.trim() || isLoading || isParsingAttachment} className="h-[46px] w-[46px]">
            <Send className="w-4 h-4" />
          </Button>
        </form>
        {isParsingAttachment && (
          <div className="mt-3 text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Reading attachment…
          </div>
        )}
        {messages.length >= 1 && !discoveryComplete && (
          <button
            onClick={handleProceed}
            className="w-full text-center text-xs text-muted-foreground hover:text-primary mt-3 transition-colors"
          >
            Skip ahead → Upload resume now
          </button>
        )}
      </div>
    </div>
  );
};

export default CareerDiscoveryChat;
