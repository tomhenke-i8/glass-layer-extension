import { useState, useRef, useEffect } from "react";
import { Mail, MessageCircle, ExternalLink, Send, Bot, User, Loader2, Bug, Lightbulb } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  ticketCreated?: boolean;
}

const FAQ_ANSWERS: Record<string, string> = {
  install: "Install Glass AI from the Chrome Web Store. After installing, click the extension icon and sign in with your account to get started.",
  privacy: "Yes! Glass AI offers three privacy tiers — including a Local-Only mode where no data leaves your device. PII is automatically redacted before any cloud processing. See our Privacy Policy for details.",
  agent: "Glass AI can handle real-world tasks like sending emails, scheduling meetings, LinkedIn outreach, paying bills, and cancelling subscriptions. You approve every action before it executes.",
  delete: "Go to Settings → Data Export to download or permanently delete all your data. You can also adjust your retention period from the same page.",
  mobile: "Glass AI is currently available as a Chrome extension and desktop application. Mobile support is on our roadmap.",
  pricing: "We offer Free ($0), Starter ($29/mo), Pro ($59/mo), and Power ($99/mo) tiers. Visit the Billing page for full details.",
};

function findFaqAnswer(message: string): string | null {
  const lower = message.toLowerCase();
  if (lower.includes("install") || lower.includes("extension") || lower.includes("chrome")) return FAQ_ANSWERS.install;
  if (lower.includes("privacy") || lower.includes("data") && lower.includes("private")) return FAQ_ANSWERS.privacy;
  if (lower.includes("agent") || lower.includes("what can")) return FAQ_ANSWERS.agent;
  if (lower.includes("delete") || lower.includes("remove") && lower.includes("data")) return FAQ_ANSWERS.delete;
  if (lower.includes("mobile") || lower.includes("phone") || lower.includes("ios") || lower.includes("android")) return FAQ_ANSWERS.mobile;
  if (lower.includes("price") || lower.includes("pricing") || lower.includes("cost") || lower.includes("plan")) return FAQ_ANSWERS.pricing;
  return null;
}

const SupportPage = () => {
  usePageTitle("Support");
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hi! I'm the Glass AI support assistant. Ask me anything about Glass AI, report a bug, or request a feature. If I can't answer, I'll create a support ticket for you." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createTicket = async (userMessage: string, type: "bug" | "feature" | "support") => {
    if (!user) {
      return "I'd love to create a ticket for you, but you'll need to **sign in** first. You can also email us directly at support@innov8.healthcare.";
    }
    try {
      await supabase.from("feature_requests").insert({
        user_id: user.id,
        title: userMessage.slice(0, 120),
        description: userMessage,
        category: type === "bug" ? "Bug Report" : type === "feature" ? "Feature Request" : "Support",
      });
      return `✅ I've created a **${type === "bug" ? "bug report" : type === "feature" ? "feature request" : "support ticket"}** for you. Our team will review it and follow up. You can also track feature requests on the [Roadmap](/roadmap) page.`;
    } catch {
      return "I wasn't able to create a ticket right now. Please email us at support@innov8.healthcare instead.";
    }
  };

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
    setSending(true);

    const lower = userMsg.toLowerCase();
    const isBug = lower.includes("bug") || lower.includes("broken") || lower.includes("error") || lower.includes("crash") || lower.includes("not working");
    const isFeature = lower.includes("feature") || lower.includes("request") || lower.includes("wish") || lower.includes("would be nice") || lower.includes("suggestion");
    const isTicket = lower.includes("ticket") || lower.includes("help me") || lower.includes("contact") || lower.includes("speak to");

    let response: string;

    if (isBug) {
      response = await createTicket(userMsg, "bug");
    } else if (isFeature) {
      response = await createTicket(userMsg, "feature");
    } else if (isTicket) {
      response = await createTicket(userMsg, "support");
    } else {
      const faqAnswer = findFaqAnswer(userMsg);
      if (faqAnswer) {
        response = faqAnswer + "\n\nIs there anything else I can help with? If this didn't answer your question, just say **\"create a ticket\"** and I'll file one for you.";
      } else {
        response = "I don't have a specific answer for that yet. Would you like me to **create a support ticket** so our team can help? Just say \"create a ticket\" or \"report a bug\", or email us at support@innov8.healthcare.";
      }
    }

    setTimeout(() => {
      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
      setSending(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold mb-2">Support</h1>
        <p className="text-muted-foreground mb-8">
          Chat with our support assistant, report bugs, or request features.
        </p>

        {/* Quick links */}
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <a
            href="mailto:support@innov8.healthcare"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:border-primary/50 transition-colors"
          >
            <Mail className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="font-medium text-foreground text-sm">Email</p>
              <p className="text-xs text-muted-foreground">support@innov8.healthcare</p>
            </div>
          </a>
          <a
            href="/roadmap"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:border-primary/50 transition-colors"
          >
            <Lightbulb className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="font-medium text-foreground text-sm">Feature Requests</p>
              <p className="text-xs text-muted-foreground">Vote on the roadmap</p>
            </div>
          </a>
          <a
            href="/specs"
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:border-primary/50 transition-colors"
          >
            <ExternalLink className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="font-medium text-foreground text-sm">Product Specs</p>
              <p className="text-xs text-muted-foreground">Technical documentation</p>
            </div>
          </a>
        </div>

        {/* Chat Interface */}
        <Card className="p-0 overflow-hidden">
          <div className="bg-card/50 border-b border-border px-4 py-3 flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Support Chat</span>
            <Badge variant="secondary" className="text-[10px]">Auto-ticketing</Badge>
          </div>

          <div className="h-[400px] overflow-y-auto p-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {msg.content.split("\n").map((line, j) => (
                    <p key={j} className={j > 0 ? "mt-1" : ""}>
                      {line.split(/(\*\*[^*]+\*\*)/g).map((part, k) =>
                        part.startsWith("**") && part.endsWith("**")
                          ? <strong key={k}>{part.slice(2, -2)}</strong>
                          : part.includes("[") && part.includes("](/")
                            ? <a key={k} href={part.match(/\(([^)]+)\)/)?.[1] || "#"} className="underline">{part.match(/\[([^\]]+)\]/)?.[1]}</a>
                            : part
                      )}
                    </p>
                  ))}
                </div>
                {msg.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 text-primary" />
                </div>
                <div className="bg-muted rounded-lg px-3 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="border-t border-border p-3 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask a question, report a bug, or request a feature..."
              className="flex-1"
            />
            <Button size="icon" onClick={handleSend} disabled={sending || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        <div className="mt-8 pt-6 border-t border-border text-xs text-muted-foreground">
          © 2026 Glass AI. All rights reserved. · Patent Pending
        </div>
      </div>
    </div>
  );
};

export default SupportPage;
