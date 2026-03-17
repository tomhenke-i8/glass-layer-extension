import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ChatAttachButton from "@/components/ChatAttachButton";
import ReactMarkdown from "react-markdown";
import type { ResumeAnalysis } from "@/types/career";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/career-chat`;

const suggestedQuestions = [
  "How should I position myself for my top match?",
  "Write me a cold outreach message",
  "What projects should I build to fill my gaps?",
  "How do I explain my experience to a recruiter?",
];

interface CareerChatProps {
  analysis: ResumeAnalysis;
}

const CareerChat = ({ analysis }: CareerChatProps) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const streamChat = async (userMessages: Msg[]) => {
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({ messages: userMessages, analysisContext: analysis }),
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
        if (line.startsWith(":") || line.trim() === "" || !line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") { streamDone = true; break; }
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content as string | undefined;
          if (content) {
            assistantSoFar += content;
            setMessages((prev) => {
              const last = prev[prev.length - 1];
              if (last?.role === "assistant") return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
              return [...prev, { role: "assistant", content: assistantSoFar }];
            });
          }
        } catch { textBuffer = line + "\n" + textBuffer; break; }
      }
    }
  };

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setIsLoading(true);
    try { await streamChat(updated); } catch (e) {
      console.error(e);
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, something went wrong. Please try again." }]);
    } finally { setIsLoading(false); }
  };

  return (
    <div className="flex flex-col h-[600px]">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="space-y-2">
                <p className="text-sm text-foreground font-medium">I've analyzed your resume. Ask me anything!</p>
                <p className="text-xs text-muted-foreground">I can help craft outreach messages, explain how to fill gaps, or strategize about specific companies.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestedQuestions.map((q) => (
                <button key={q} onClick={() => send(q)} className="text-left text-xs p-3 rounded-lg border border-border bg-muted/20 text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground" : "border border-border bg-card"}`}>
              {msg.role === "assistant" ? (
                <div className="prose prose-sm max-w-none [&_p]:text-foreground [&_p]:text-sm [&_li]:text-foreground [&_li]:text-sm [&_strong]:text-foreground">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : <p>{msg.content}</p>}
            </div>
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start"><div className="border border-border bg-card rounded-lg px-4 py-3"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div></div>
        )}
      </div>

      <div className="border-t border-border pt-4">
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
          <ChatAttachButton attachedFile={null} onFileAttach={() => {}} />
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your resume, companies, outreach..." className="flex-1 bg-muted/30 border border-border rounded-lg px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors" disabled={isLoading} />
          <Button size="icon" type="submit" disabled={!input.trim() || isLoading} className="h-[46px] w-[46px]"><Send className="w-4 h-4" /></Button>
        </form>
      </div>
    </div>
  );
};

export default CareerChat;
