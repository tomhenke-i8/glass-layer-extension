import { useState } from "react";
import { Project, ProjectParticipant, ProjectMessage } from "@/hooks/useProjects";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { format } from "date-fns";
import { Send, Users, User, MessageSquare } from "lucide-react";

interface Props {
  project: Project;
  participants: ProjectParticipant[];
  messages: ProjectMessage[];
  onSendMessage: (m: Partial<ProjectMessage>) => Promise<any>;
}

export default function ProjectMessagesTab({ project, participants, messages, onSendMessage }: Props) {
  const [body, setBody] = useState("");
  const [recipientId, setRecipientId] = useState<string>("all");
  const [channel, setChannel] = useState("in_app");
  const [sending, setSending] = useState(false);

  const activeParticipants = participants.filter(p => p.status !== "removed");

  const handleSend = async () => {
    if (!body.trim()) return;
    setSending(true);
    try {
      await onSendMessage({
        body: body.trim(),
        recipient_id: recipientId === "all" ? null : recipientId,
        channel,
        message_type: "message",
        sender_name: "You",
      });
      toast.success(recipientId === "all" ? "Group message sent" : "Message sent");
      setBody("");
    } catch {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Compose */}
      <Card>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-3">
            <Select value={recipientId} onValueChange={setRecipientId}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <span className="flex items-center gap-2"><Users className="w-3.5 h-3.5" /> Everyone</span>
                </SelectItem>
                {activeParticipants.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    <span className="flex items-center gap-2"><User className="w-3.5 h-3.5" /> {p.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_app">In-App</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Textarea
            placeholder="Write your message..."
            value={body}
            onChange={e => setBody(e.target.value)}
            rows={3}
          />
          <div className="flex justify-end">
            <Button onClick={handleSend} disabled={sending || !body.trim()} className="gap-1.5">
              <Send className="w-4 h-4" /> {sending ? "Sending..." : "Send"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Message history */}
      {messages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No messages yet. Send one above!
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {messages.map(msg => {
            const recipient = msg.recipient_id
              ? participants.find(p => p.id === msg.recipient_id)
              : null;
            return (
              <Card key={msg.id}>
                <CardContent className="py-3">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{msg.sender_name || "System"}</span>
                      <Badge variant="outline" className="text-xs">{msg.channel}</Badge>
                      {msg.message_type !== "message" && (
                        <Badge variant="secondary" className="text-xs">{msg.message_type}</Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(msg.created_at), "MMM d, h:mm a")}
                    </span>
                  </div>
                  {recipient && (
                    <p className="text-xs text-muted-foreground mb-1">To: {recipient.name}</p>
                  )}
                  {!msg.recipient_id && (
                    <p className="text-xs text-muted-foreground mb-1">To: Everyone</p>
                  )}
                  <p className="text-sm text-foreground/90">{msg.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
