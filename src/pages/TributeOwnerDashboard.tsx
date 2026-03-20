import { useState, useCallback, useEffect } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { useParams, useNavigate } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft, Users, CheckCircle2, Clock, Mail, Phone, Calendar,
  Download, Search, UserPlus, MessageSquare, MoreHorizontal,
  Send, Bell, Copy, Heart, ExternalLink, BarChart3, Share2
} from "lucide-react";

interface TributeParticipant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  tribute_slug: string;
  created_at: string;
  invited_at: string | null;
  notes: string | null;
}

export default function TributeOwnerDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  usePageTitle(`Manage: ${slug || "Tribute"}`);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [messageRecipient, setMessageRecipient] = useState<"all" | string>("all");
  const queryClient = useQueryClient();

  // Fetch participants
  const { data: participants = [], isLoading } = useQuery({
    queryKey: ["tribute_participants", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tribute_participants" as any)
        .select("*")
        .eq("tribute_slug", slug!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as TributeParticipant[];
    },
    enabled: !!user && !!slug,
    refetchInterval: 30000, // Poll every 30s for new signups
  });

  // Fetch messages from project_messages (linked by slug in metadata)
  const { data: messages = [] } = useQuery({
    queryKey: ["tribute_messages", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_messages" as any)
        .select("*")
        .eq("metadata->>tribute_slug", slug!)
        .order("created_at", { ascending: false });
      if (error) return [];
      return (data || []) as any[];
    },
    enabled: !!user && !!slug,
  });

  // Add participant
  const addParticipant = useMutation({
    mutationFn: async () => {
      if (!newName.trim() || !newEmail.trim()) throw new Error("Name and email required");
      const { error } = await supabase
        .from("tribute_participants" as any)
        .insert({
          name: newName.trim(),
          email: newEmail.trim().toLowerCase(),
          phone: newPhone.trim() || null,
          tribute_slug: slug,
        } as any);
      if (error) {
        if (error.code === "23505") throw new Error("Already signed up");
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tribute_participants", slug] });
      toast.success(`Added ${newName.trim()}`);
      setNewName(""); setNewEmail(""); setNewPhone("");
      setShowAddDialog(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to add"),
  });

  // Stats
  const totalSignups = participants.length;
  const withPhone = participants.filter(p => p.phone).length;
  const recentSignups = participants.filter(p => {
    const d = new Date(p.created_at);
    const now = new Date();
    return (now.getTime() - d.getTime()) < 7 * 24 * 60 * 60 * 1000;
  }).length;

  const filtered = participants.filter(p =>
    !search ||
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.email.toLowerCase().includes(search.toLowerCase())
  );

  const exportCsv = () => {
    const headers = ["Name", "Email", "Phone", "Signed Up"];
    const rows = filtered.map(p => [
      p.name, p.email, p.phone || "", format(new Date(p.created_at), "yyyy-MM-dd HH:mm"),
    ]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${slug}-participants-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  const copySignupLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/tribute/${slug}`);
    toast.success("Signup link copied!");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/projects")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <Heart className="w-6 h-6 text-rose-400" />
            <h1 className="text-2xl font-bold text-foreground">
              {slug === "team-nancy" ? "Team Nancy" : slug}
            </h1>
            <Badge className="bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="w-3 h-3 mr-1" /> Live
            </Badge>
            <Badge variant="outline">Tribute</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Greatest Gift tribute — collecting memories and messages
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={copySignupLink} className="gap-1.5">
            <Copy className="w-3.5 h-3.5" /> Copy Link
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.open(`/tribute/${slug}`, "_blank")} className="gap-1.5">
            <ExternalLink className="w-3.5 h-3.5" /> View Page
          </Button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Total Signups" value={totalSignups} />
        <StatCard icon={Clock} label="This Week" value={recentSignups} />
        <StatCard icon={Phone} label="With Phone" value={withPhone} />
        <StatCard icon={Mail} label="Email Only" value={totalSignups - withPhone} />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="overview" className="gap-1.5">
            <BarChart3 className="w-4 h-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="people" className="gap-1.5">
            <Users className="w-4 h-4" /> People
            <Badge variant="secondary" className="ml-1 text-xs">{totalSignups}</Badge>
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-1.5">
            <MessageSquare className="w-4 h-4" /> Messages
          </TabsTrigger>
        </TabsList>

        {/* ═══ OVERVIEW TAB ═══ */}
        <TabsContent value="overview">
          <div className="space-y-4 mt-4">
            {/* Signup progress — arbitrary goal of collecting messages */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Signup Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl font-bold text-foreground">{totalSignups}</span>
                  <span className="text-sm text-muted-foreground">people signed up</span>
                </div>
                <Progress value={Math.min(100, (totalSignups / Math.max(totalSignups, 20)) * 100)} className="h-2" />
              </CardContent>
            </Card>

            {/* Recent signups */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Recent Signups</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {participants.slice(0, 8).map(p => (
                  <div key={p.id} className="flex items-center gap-3 text-sm">
                    <div className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-500/20 flex items-center justify-center text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      {p.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-medium text-foreground">{p.name}</span>
                      <span className="text-muted-foreground ml-2">{p.email}</span>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(new Date(p.created_at), "MMM d")}
                    </span>
                  </div>
                ))}
                {participants.length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No signups yet — share the link!</p>
                )}
              </CardContent>
            </Card>

            {/* Share section */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-primary" /> Share & Invite
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={`${window.location.origin}/tribute/${slug}`}
                    className="font-mono text-xs"
                  />
                  <Button variant="outline" size="icon" onClick={copySignupLink}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Share this link with family and friends. Anyone with the link can sign up.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ═══ PEOPLE TAB ═══ */}
        <TabsContent value="people">
          <div className="space-y-4 mt-4">
            {/* Toolbar */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search people..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5">
                    <UserPlus className="w-4 h-4" /> Add Person
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Participant Manually</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <div>
                      <Label>Name *</Label>
                      <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Jane Smith" />
                    </div>
                    <div>
                      <Label>Email *</Label>
                      <Input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="jane@example.com" type="email" />
                    </div>
                    <div>
                      <Label>Phone</Label>
                      <Input value={newPhone} onChange={e => setNewPhone(e.target.value)} placeholder="+1 555-0123" />
                    </div>
                    <Button
                      onClick={() => addParticipant.mutate()}
                      disabled={addParticipant.isPending || !newName.trim() || !newEmail.trim()}
                      className="w-full"
                    >
                      {addParticipant.isPending ? "Adding..." : "Add Participant"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1.5">
                <Download className="w-4 h-4" /> Export
              </Button>
            </div>

            {/* Participant table */}
            <Card>
              <ScrollArea className="h-[500px]">
                {filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                    <Users className="w-8 h-8 mb-2 opacity-50" />
                    <p>{search ? "No matching participants" : "No participants yet"}</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Signed Up</TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map(p => (
                        <TableRow key={p.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                {p.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="font-medium">{p.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1.5 text-sm">
                              <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                              {p.email}
                            </span>
                          </TableCell>
                          <TableCell>
                            {p.phone ? (
                              <span className="flex items-center gap-1.5 text-sm">
                                <Phone className="w-3.5 h-3.5 text-muted-foreground" />
                                {p.phone}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-xs">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(p.created_at), "MMM d, h:mm a")}
                            </span>
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  className="gap-2"
                                  onClick={() => {
                                    setMessageRecipient(p.id);
                                    setShowMessageDialog(true);
                                  }}
                                >
                                  <Send className="w-4 h-4" /> Send Message
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2">
                                  <Bell className="w-4 h-4" /> Send Reminder
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </ScrollArea>
            </Card>
          </div>
        </TabsContent>

        {/* ═══ MESSAGES TAB ═══ */}
        <TabsContent value="messages">
          <div className="space-y-4 mt-4">
            {/* Compose */}
            <Card>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {messageRecipient === "all"
                      ? `All ${totalSignups} participants`
                      : participants.find(p => p.id === messageRecipient)?.name || "Selected"
                    }
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => setMessageRecipient("all")}
                  >
                    Send to All
                  </Button>
                </div>
                <Textarea
                  placeholder="Write your message to participants..."
                  value={messageBody}
                  onChange={e => setMessageBody(e.target.value)}
                  rows={3}
                />
                <div className="flex justify-between items-center">
                  <p className="text-xs text-muted-foreground">
                    Messages will be logged here. Email/SMS delivery coming soon via the execution layer.
                  </p>
                  <Button
                    disabled={!messageBody.trim()}
                    className="gap-1.5"
                    onClick={async () => {
                      try {
                        await supabase.from("project_messages" as any).insert({
                          project_id: "00000000-0000-0000-0000-000000000000", // placeholder
                          sender_id: user?.id,
                          sender_name: "Owner",
                          body: messageBody.trim(),
                          channel: "in_app",
                          message_type: messageRecipient === "all" ? "announcement" : "message",
                          metadata: { tribute_slug: slug, recipient_participant_id: messageRecipient === "all" ? null : messageRecipient },
                        } as any);
                        toast.success(messageRecipient === "all" ? "Group message logged" : "Message logged");
                        setMessageBody("");
                        queryClient.invalidateQueries({ queryKey: ["tribute_messages", slug] });
                      } catch {
                        toast.error("Failed to send");
                      }
                    }}
                  >
                    <Send className="w-4 h-4" /> Log Message
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Message history */}
            {messages.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  No messages yet. Compose one above!
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {messages.map((msg: any) => (
                  <Card key={msg.id}>
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">{msg.sender_name || "Owner"}</span>
                          <Badge variant="outline" className="text-xs">{msg.message_type}</Badge>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(msg.created_at), "MMM d, h:mm a")}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90">{msg.body}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 flex items-center gap-3">
      <div className="p-2 rounded-md bg-primary/10">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div>
        <p className="text-xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
