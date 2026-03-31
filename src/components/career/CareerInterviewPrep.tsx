import { useState, useRef, useEffect } from "react";
import { Send, Loader2, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import ChatAttachButton from "@/components/ChatAttachButton";
import ReactMarkdown from "react-markdown";
import type { ResumeAnalysis } from "@/types/career";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/career-interview-prep`;

interface CareerInterviewPrepProps {
  analysis: ResumeAnalysis;
}

const CareerInterviewPrep = ({ analysis }: CareerInterviewPrepProps) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [started, setStarted] = useState(false);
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
      body: JSON.stringify({
        messages: allMessages,
        analysisContext: analysis,
        targetRole: selectedRole,
        targetCompany: selectedCompany,
      }),
    });

    if (!resp.ok || !resp.body) {
      const err = await resp.json().catch(() => ({ error: "Stream failed" }));
      throw new Error(err.error || "Failed to start stream");
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = "";
    let assistantSoFar = "";

    while (true) {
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
        if (jsonStr === "[DONE]") return;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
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

  const startInterview = async () => {
    if (!selectedCompany || !selectedRole) return;
    setStarted(true);
    setIsLoading(true);
    const initial: Msg[] = [{ role: "user", content: `I'm preparing for a ${selectedRole} interview at ${selectedCompany}. Let's start the mock interview.` }];
    setMessages(initial);
    try { await streamChat(initial); } catch (e) { console.error(e); } finally { setIsLoading(false); }
  };

  const send = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const userMsg: Msg = { role: "user", content: text.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setIsLoading(true);
    try { await streamChat(updated); } catch (e) { console.error(e); } finally { setIsLoading(false); }
  };

  if (!started) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
          <GraduationCap className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <div className="space-y-2">
            <p className="text-sm text-foreground font-medium">Mock Interview Practice</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Select a target company and role, and I'll run a realistic mock interview tailored to your background.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-wider text-primary">Target Company</span>
            <div className="flex flex-wrap gap-2">
              {analysis.targetCompanies.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setSelectedCompany(c.name);
                    if (c.roles.length > 0 && !selectedRole) setSelectedRole(c.roles[0]);
                  }}
                  className={`text-xs px-3 py-2 rounded-lg border transition-colors ${
                    selectedCompany === c.name
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {selectedCompany && (
            <div className="space-y-2">
              <span className="text-xs font-medium uppercase tracking-wider text-primary">Target Role</span>
              <div className="flex flex-wrap gap-2">
                {(analysis.targetCompanies.find((c) => c.name === selectedCompany)?.roles || []).map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={`text-xs px-3 py-2 rounded-lg border transition-colors ${
                      selectedRole === role
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-border bg-muted/20 text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedCompany && selectedRole && (
            <Button onClick={startInterview} className="w-full">
              Start Mock Interview →
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[600px]">
      <div className="flex items-center gap-2 pb-3 border-b border-border mb-4">
        <GraduationCap className="w-4 h-4 text-primary" />
        <span className="text-xs text-muted-foreground">Mock Interview: <strong className="text-foreground">{selectedRole}</strong> at <strong className="text-foreground">{selectedCompany}</strong></span>
        <button onClick={() => { setStarted(false); setMessages([]); }} className="ml-auto text-xs font-medium uppercase tracking-wider text-primary hover:underline">Reset</button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
        {messages.filter(m => !(m.role === "user" && m.content.includes("Let's start the mock interview"))).map((msg, i) => (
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
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your answer..." className="flex-1 bg-muted/30 border border-border rounded-lg px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors" disabled={isLoading} />
          <Button size="icon" type="submit" disabled={!input.trim() || isLoading} className="h-[46px] w-[46px]"><Send className="w-4 h-4" /></Button>
        </form>
      </div>
    </div>
  );
};

export default CareerInterviewPrep;
