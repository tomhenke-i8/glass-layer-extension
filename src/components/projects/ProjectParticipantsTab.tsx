import { useState } from "react";
import { Project, ProjectParticipant } from "@/hooks/useProjects";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  UserPlus, Search, MoreHorizontal, Mail, Phone,
  CheckCircle2, Clock, XCircle, UserMinus, Send, Bell
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const STATUS_STYLES: Record<string, { icon: React.ElementType; color: string }> = {
  invited: { icon: Clock, color: "text-amber-400" },
  active: { icon: CheckCircle2, color: "text-blue-400" },
  completed: { icon: CheckCircle2, color: "text-emerald-400" },
  declined: { icon: XCircle, color: "text-destructive" },
  removed: { icon: UserMinus, color: "text-muted-foreground" },
};

interface Props {
  project: Project;
  participants: ProjectParticipant[];
  onAddParticipant: (p: Partial<ProjectParticipant>) => Promise<any>;
  onRemoveParticipant: (id: string) => Promise<any>;
}

export default function ProjectParticipantsTab({ project, participants, onAddParticipant, onRemoveParticipant }: Props) {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [adding, setAdding] = useState(false);

  const active = participants.filter(p => p.status !== "removed");
  const filtered = active.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.email && p.email.toLowerCase().includes(search.toLowerCase()))
  );

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      await onAddParticipant({
        name: newName.trim(),
        email: newEmail.trim() || null,
        phone: newPhone.trim() || null,
      });
      toast.success(`Added ${newName.trim()}`);
      setNewName(""); setNewEmail(""); setNewPhone("");
      setShowAdd(false);
    } catch {
      toast.error("Failed to add participant");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (p: ProjectParticipant) => {
    try {
      await onRemoveParticipant(p.id);
      toast.success(`Removed ${p.name}`);
    } catch {
      toast.error("Failed to remove");
    }
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search people..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <UserPlus className="w-4 h-4" /> Add Person
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Participant</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Name *</Label>
                <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Jane Smith" />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="jane@example.com" type="email" />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="+1 555-0123" />
              </div>
              <Button onClick={handleAdd} disabled={adding || !newName.trim()} className="w-full">
                {adding ? "Adding..." : "Add Participant"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {active.length === 0 ? "No participants yet. Add someone to get started!" : "No matching participants."}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map(p => {
            const style = STATUS_STYLES[p.status] || STATUS_STYLES.invited;
            const StatusIcon = style.icon;
            return (
              <Card key={p.id}>
                <CardContent className="py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                    {p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground truncate">{p.name}</span>
                      <StatusIcon className={`w-3.5 h-3.5 ${style.color} shrink-0`} />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      {p.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {p.email}</span>}
                      {p.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {p.phone}</span>}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0">
                    {p.responded_at
                      ? `Responded ${format(new Date(p.responded_at), "MMM d")}`
                      : p.reminder_count > 0
                        ? `Reminded ${p.reminder_count}x`
                        : "Invited"
                    }
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="shrink-0">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="gap-2">
                        <Send className="w-4 h-4" /> Send Message
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2">
                        <Bell className="w-4 h-4" /> Send Reminder
                      </DropdownMenuItem>
                      <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleRemove(p)}>
                        <UserMinus className="w-4 h-4" /> Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
