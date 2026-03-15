import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { CheckCircle, XCircle, Eye, TrendingUp, MessageSquare, AlertTriangle, ThumbsUp, ThumbsDown, Send } from "lucide-react";
import AppShell from "@/components/AppShell";

interface TaskSubmission {
  id: string;
  user_id: string;
  submission_type: string;
  original_task_id: string | null;
  title: string;
  description: string | null;
  task_config: Record<string, unknown>;
  category: string;
  tags: string[];
  review_status: string;
  reviewer_notes: string | null;
  pricing_type: string;
  price_cents: number;
  created_at: string;
}

interface ChatSignal {
  id: string;
  user_id: string;
  signal_type: string;
  signal_value: string;
  source_message: string;
  confidence: number;
  actioned: boolean;
  created_at: string;
}

interface WorkflowPreview {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  category: string;
  steps: unknown;
  run_count: number;
  tags: string[];
  created_at: string;
}

export default function AdminTaskReviewPage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [signals, setSignals] = useState<ChatSignal[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowPreview[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("submissions");

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [subRes, sigRes, wfRes] = await Promise.all([
      supabase.from("task_submissions" as any).select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_signals" as any).select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("agent_workflows").select("*").order("run_count", { ascending: false }).limit(50),
    ]);

    if (subRes.data) setSubmissions(subRes.data as unknown as TaskSubmission[]);
    if (sigRes.data) setSignals(sigRes.data as unknown as ChatSignal[]);
    if (wfRes.data) setWorkflows(wfRes.data as unknown as WorkflowPreview[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Realtime subscription for new submissions and signals
  useEffect(() => {
    const channel = supabase
      .channel("admin-review-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "task_submissions" }, (payload) => {
        setSubmissions(prev => [payload.new as unknown as TaskSubmission, ...prev]);
        toast.info("New task submission received!");
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_signals" }, (payload) => {
        setSignals(prev => [payload.new as unknown as ChatSignal, ...prev]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const reviewSubmission = async (id: string, status: 'approved' | 'rejected' | 'published') => {
    const { error } = await supabase.from("task_submissions" as any).update({
      review_status: status,
      reviewer_notes: reviewNotes[id] || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user?.id,
    } as any).eq("id", id);

    if (error) {
      toast.error("Failed to update review");
    } else {
      toast.success(`Task ${status}!`);
      setSubmissions(prev => prev.map(s => s.id === id ? { ...s, review_status: status } : s));
    }
  };

  const signalStats = {
    positive: signals.filter(s => s.signal_type === 'sentiment' && s.signal_value === 'positive').length,
    negative: signals.filter(s => s.signal_type === 'sentiment' && s.signal_value === 'negative').length,
    featureRequests: signals.filter(s => s.signal_type === 'feature_request').length,
    supportRequests: signals.filter(s => s.signal_type === 'support_request').length,
    bugReports: signals.filter(s => s.signal_type === 'bug_report').length,
  };

  const pendingSubmissions = submissions.filter(s => s.review_status === 'pending');

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Task Review & Signals Dashboard</h1>
          <p className="text-muted-foreground">Screen submissions, review user workflows, and monitor chat sentiment.</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Card className="border-orange-500/30 bg-orange-500/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-500">{pendingSubmissions.length}</div>
              <div className="text-xs text-muted-foreground">Pending Reviews</div>
            </CardContent>
          </Card>
          <Card className="border-green-500/30 bg-green-500/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-500">{signalStats.positive}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><ThumbsUp className="h-3 w-3" /> Positive</div>
            </CardContent>
          </Card>
          <Card className="border-red-500/30 bg-red-500/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-500">{signalStats.negative}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><ThumbsDown className="h-3 w-3" /> Negative</div>
            </CardContent>
          </Card>
          <Card className="border-blue-500/30 bg-blue-500/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-500">{signalStats.featureRequests}</div>
              <div className="text-xs text-muted-foreground">Feature Requests</div>
            </CardContent>
          </Card>
          <Card className="border-yellow-500/30 bg-yellow-500/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-500">{signalStats.bugReports}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><AlertTriangle className="h-3 w-3" /> Bugs</div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 w-full max-w-md">
            <TabsTrigger value="submissions">
              Submissions {pendingSubmissions.length > 0 && <Badge variant="destructive" className="ml-1 h-5 px-1.5">{pendingSubmissions.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="workflows">User Workflows</TabsTrigger>
            <TabsTrigger value="signals">Chat Signals</TabsTrigger>
          </TabsList>

          {/* ─── Task Submissions Tab ─── */}
          <TabsContent value="submissions" className="space-y-4 mt-4">
            {loading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : submissions.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No submissions yet. Users will appear here when they submit task corrections or new skills.</CardContent></Card>
            ) : (
              submissions.map(sub => (
                <Card key={sub.id} className={sub.review_status === 'pending' ? 'border-orange-500/40' : ''}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{sub.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={sub.submission_type === 'correction' ? 'secondary' : 'default'}>
                          {sub.submission_type}
                        </Badge>
                        <Badge variant={
                          sub.review_status === 'pending' ? 'outline' :
                          sub.review_status === 'approved' ? 'default' :
                          sub.review_status === 'published' ? 'default' : 'destructive'
                        }>
                          {sub.review_status}
                        </Badge>
                        {sub.pricing_type === 'paid' && (
                          <Badge className="bg-emerald-600">${(sub.price_cents / 100).toFixed(2)}</Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription>{sub.category} · {new Date(sub.created_at).toLocaleDateString()}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {sub.description && <p className="text-sm text-muted-foreground">{sub.description}</p>}
                    {sub.original_task_id && (
                      <p className="text-xs text-muted-foreground">Corrects task: <code className="text-xs">{sub.original_task_id}</code></p>
                    )}
                    {sub.review_status === 'pending' && (
                      <div className="space-y-2 pt-2 border-t border-border">
                        <Textarea
                          placeholder="Reviewer notes (optional)..."
                          value={reviewNotes[sub.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [sub.id]: e.target.value }))}
                          className="text-sm"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => reviewSubmission(sub.id, 'approved')} className="bg-green-600 hover:bg-green-700">
                            <CheckCircle className="h-4 w-4 mr-1" /> Approve
                          </Button>
                          <Button size="sm" onClick={() => reviewSubmission(sub.id, 'published')} variant="default">
                            <Send className="h-4 w-4 mr-1" /> Publish to Library
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => reviewSubmission(sub.id, 'rejected')}>
                            <XCircle className="h-4 w-4 mr-1" /> Reject
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* ─── User Workflows Tab ─── */}
          <TabsContent value="workflows" className="space-y-4 mt-4">
            {workflows.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No user workflows found.</CardContent></Card>
            ) : (
              workflows.map(wf => (
                <Card key={wf.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{wf.name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{wf.category}</Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" /> {wf.run_count} runs
                        </Badge>
                      </div>
                    </div>
                    <CardDescription>{wf.description || 'No description'}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 flex-wrap">
                      {wf.tags?.map(tag => <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>)}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline">
                        <Eye className="h-4 w-4 mr-1" /> Preview Steps
                      </Button>
                      <Button size="sm" variant="default">
                        <Send className="h-4 w-4 mr-1" /> Publish to Marketplace
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* ─── Chat Signals Tab ─── */}
          <TabsContent value="signals" className="space-y-3 mt-4">
            {signals.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No chat signals captured yet. Signals are logged in real-time as users interact with the chat.</CardContent></Card>
            ) : (
              signals.slice(0, 50).map(sig => (
                <Card key={sig.id} className="p-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {sig.signal_type === 'sentiment' && sig.signal_value === 'positive' && <ThumbsUp className="h-4 w-4 text-green-500" />}
                      {sig.signal_type === 'sentiment' && sig.signal_value === 'negative' && <ThumbsDown className="h-4 w-4 text-red-500" />}
                      {sig.signal_type === 'feature_request' && <TrendingUp className="h-4 w-4 text-blue-500" />}
                      {sig.signal_type === 'support_request' && <MessageSquare className="h-4 w-4 text-purple-500" />}
                      {sig.signal_type === 'bug_report' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">{sig.signal_type.replace('_', ' ')}</Badge>
                        <span className="text-xs text-muted-foreground">{new Date(sig.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-foreground mt-1 truncate">{sig.source_message}</p>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
