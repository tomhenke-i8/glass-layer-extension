import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  CheckCircle, XCircle, Eye, TrendingUp, MessageSquare, AlertTriangle,
  ThumbsUp, ThumbsDown, Send, Play, Loader2, FlaskConical, BarChart3,
  Lightbulb, Plug, Bot, Mail, Globe, Zap, Archive, FolderOpen, Rocket, Heart
} from "lucide-react";
import WedgeRoadmapPanel from "@/components/admin/WedgeRoadmapPanel";
import ErrorReportsPanel from "@/components/admin/ErrorReportsPanel";
import TributeParticipantsPanel from "@/components/admin/TributeParticipantsPanel";
import SessionsPanel from "@/components/admin/SessionsPanel";
import ArtifactsPanel from "@/components/admin/ArtifactsPanel";
import AppShell from "@/components/AppShell";
import { TASK_LIBRARY as CONSUMER_TASK_LIBRARY } from "@/lib/task-library";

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

interface AuditResult {
  id: string;
  run_id: string;
  task_label: string;
  task_category: string;
  input_prompt: string;
  input_steps: string[];
  output_response: string;
  alignment_score: number | null;
  alignment_notes: string | null;
  status: string;
  error_message: string | null;
  created_at: string;
}

export default function AdminTaskReviewPage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [signals, setSignals] = useState<ChatSignal[]>([]);
  const [workflows, setWorkflows] = useState<WorkflowPreview[]>([]);
  const [auditResults, setAuditResults] = useState<AuditResult[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("submissions");
  const [auditRunning, setAuditRunning] = useState(false);
  const [auditProgress, setAuditProgress] = useState(0);
  const [expandedAudit, setExpandedAudit] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [subRes, sigRes, wfRes, auditRes] = await Promise.all([
      supabase.from("task_submissions" as any).select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("chat_signals" as any).select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("agent_workflows").select("*").order("run_count", { ascending: false }).limit(50),
      supabase.from("task_audit_results" as any).select("*").order("created_at", { ascending: false }).limit(500),
    ]);

    if (subRes.data) setSubmissions(subRes.data as unknown as TaskSubmission[]);
    if (sigRes.data) setSignals(sigRes.data as unknown as ChatSignal[]);
    if (wfRes.data) setWorkflows(wfRes.data as unknown as WorkflowPreview[]);
    if (auditRes.data) setAuditResults(auditRes.data as unknown as AuditResult[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const channel = supabase
      .channel(`admin-review-realtime-${Math.random().toString(36).slice(2, 10)}`)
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

  // ─── Batch Audit ───
  const runBatchAudit = async (batchSize?: number) => {
    setAuditRunning(true);
    setAuditProgress(0);

    const tasksToAudit = CONSUMER_TASK_LIBRARY.slice(0, batchSize || CONSUMER_TASK_LIBRARY.length).map(task => {
      const steps: string[] = [`Understand what you need: ${task.prompt}`];
      if (task.capabilities) task.capabilities.forEach(cap => steps.push(cap));
      steps.push("Review and refine the result together");
      steps.push("Finalize and deliver the completed output");
      return {
        label: task.label,
        prompt: task.prompt,
        category: task.category,
        steps,
      };
    });

    // Run in batches of 5 to avoid timeouts
    const BATCH_SIZE = 5;
    const runId = crypto.randomUUID();
    let completed = 0;

    for (let i = 0; i < tasksToAudit.length; i += BATCH_SIZE) {
      const batch = tasksToAudit.slice(i, i + BATCH_SIZE);
      try {
        await supabase.functions.invoke("batch-task-audit", {
          body: { tasks: batch, run_id: runId },
        });
      } catch (err) {
        console.error("Batch failed:", err);
      }
      completed += batch.length;
      setAuditProgress(Math.round((completed / tasksToAudit.length) * 100));
    }

    toast.success(`Audit complete — ${completed} tasks processed`);
    setAuditRunning(false);
    setAuditProgress(100);
    fetchAll(); // Refresh results
  };

  const capabilityGaps = signals.filter(s => s.signal_type === 'capability_gap');

  const signalStats = {
    positive: signals.filter(s => s.signal_type === 'sentiment' && s.signal_value === 'positive').length,
    negative: signals.filter(s => s.signal_type === 'sentiment' && s.signal_value === 'negative').length,
    featureRequests: signals.filter(s => s.signal_type === 'feature_request').length,
    supportRequests: signals.filter(s => s.signal_type === 'support_request').length,
    bugReports: signals.filter(s => s.signal_type === 'bug_report').length,
    capabilityGaps: capabilityGaps.length,
  };

  // Group capability gaps by category for the pipeline view
  const GAP_CATEGORIES: Record<string, { label: string; icon: React.ReactNode; patterns: RegExp[] }> = {
    integrations: { label: "Integrations", icon: <Plug className="h-4 w-4" />, patterns: [/integrate|connect to|sync with|hook into|api for/i] },
    app_building: { label: "App / Code Building", icon: <Bot className="h-4 w-4" />, patterns: [/build me|create a custom|develop a|make me a|write code|make a website/i] },
    automation: { label: "Automation", icon: <Zap className="h-4 w-4" />, patterns: [/automate|schedule|trigger|webhook|cron|recurring/i] },
    messaging: { label: "Email / Messaging", icon: <Mail className="h-4 w-4" />, patterns: [/send.*email|text message|sms|push notification|slack message/i] },
    data_access: { label: "External Data Access", icon: <Globe className="h-4 w-4" />, patterns: [/access my|read my|scan my|import from|scrape|crawl|monitor/i] },
    ai_custom: { label: "Custom AI / Models", icon: <Lightbulb className="h-4 w-4" />, patterns: [/train|fine-?tune|custom model|my own ai|payment|stripe|checkout/i] },
  };

  const gapsByCategory = Object.entries(GAP_CATEGORIES).map(([key, cat]) => {
    const matches = capabilityGaps.filter(g =>
      cat.patterns.some(p => p.test(g.signal_value || g.source_message))
    );
    return { key, ...cat, count: matches.length, signals: matches };
  }).sort((a, b) => b.count - a.count);

  const uncategorizedGaps = capabilityGaps.filter(g =>
    !Object.values(GAP_CATEGORIES).some(cat =>
      cat.patterns.some(p => p.test(g.signal_value || g.source_message))
    )
  );

  const pendingSubmissions = submissions.filter(s => s.review_status === 'pending');

  // Audit stats
  const auditRuns = [...new Set(auditResults.map(r => r.run_id))];
  const latestRunId = auditRuns[0];
  const latestResults = auditResults.filter(r => r.run_id === latestRunId);
  const avgAlignment = latestResults.length > 0
    ? Math.round(latestResults.filter(r => r.alignment_score != null).reduce((s, r) => s + (r.alignment_score || 0), 0) / Math.max(1, latestResults.filter(r => r.alignment_score != null).length))
    : 0;
  const weakResults = latestResults.filter(r => (r.alignment_score || 0) < 40);
  const errorResults = latestResults.filter(r => r.status === 'error');

  return (
    <AppShell>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Task Review & Signals Dashboard</h1>
          <p className="text-muted-foreground">Screen submissions, review user workflows, monitor chat sentiment, and audit task quality.</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <Card className="border-warning/30 bg-warning/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-warning">{pendingSubmissions.length}</div>
              <div className="text-xs text-muted-foreground">Pending Reviews</div>
            </CardContent>
          </Card>
          <Card className="border-success/30 bg-success/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-success">{signalStats.positive}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><ThumbsUp className="h-3 w-3" /> Positive</div>
            </CardContent>
          </Card>
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-destructive">{signalStats.negative}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><ThumbsDown className="h-3 w-3" /> Negative</div>
            </CardContent>
          </Card>
          <Card className="border-info/30 bg-info/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-info">{signalStats.featureRequests}</div>
              <div className="text-xs text-muted-foreground">Feature Requests</div>
            </CardContent>
          </Card>
          <Card className="border-warning/30 bg-warning/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-warning">{signalStats.bugReports}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><AlertTriangle className="h-3 w-3" /> Bugs</div>
            </CardContent>
          </Card>
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">{signalStats.capabilityGaps}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1"><Lightbulb className="h-3 w-3" /> Capability Gaps</div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-10 w-full max-w-5xl">
            <TabsTrigger value="submissions">
              Submissions {pendingSubmissions.length > 0 && <Badge variant="destructive" className="ml-1 h-5 px-1.5">{pendingSubmissions.length}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="pipeline" className="gap-1">
              <Lightbulb className="h-3.5 w-3.5" /> Pipeline
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-1">
              <Archive className="h-3.5 w-3.5" /> Sessions
            </TabsTrigger>
            <TabsTrigger value="artifacts" className="gap-1">
              <FolderOpen className="h-3.5 w-3.5" /> Artifacts
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-1">
              <FlaskConical className="h-3.5 w-3.5" /> Audit
            </TabsTrigger>
            <TabsTrigger value="workflows">Workflows</TabsTrigger>
            <TabsTrigger value="signals">Signals</TabsTrigger>
            <TabsTrigger value="errors" className="gap-1">
              <AlertTriangle className="h-3.5 w-3.5" /> Errors
            </TabsTrigger>
            <TabsTrigger value="tributes" className="gap-1">
              <Heart className="h-3.5 w-3.5" /> Tributes
            </TabsTrigger>
            <TabsTrigger value="wedges" className="gap-1">
              <Rocket className="h-3.5 w-3.5" /> Wedges
            </TabsTrigger>
          </TabsList>

          {/* ─── Task Submissions Tab ─── */}
          <TabsContent value="submissions" className="space-y-4 mt-4">
            {loading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : submissions.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No submissions yet.</CardContent></Card>
            ) : (
              submissions.map(sub => (
                <Card key={sub.id} className={sub.review_status === 'pending' ? 'border-orange-500/40' : ''}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{sub.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={sub.submission_type === 'correction' ? 'secondary' : 'default'}>{sub.submission_type}</Badge>
                        <Badge variant={
                          sub.review_status === 'pending' ? 'outline' :
                          sub.review_status === 'approved' ? 'default' :
                          sub.review_status === 'published' ? 'default' : 'destructive'
                        }>{sub.review_status}</Badge>
                        {sub.pricing_type === 'paid' && <Badge className="bg-success">${(sub.price_cents / 100).toFixed(2)}</Badge>}
                      </div>
                    </div>
                    <CardDescription>{sub.category} · {new Date(sub.created_at).toLocaleDateString()}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {sub.description && <p className="text-sm text-muted-foreground">{sub.description}</p>}
                    {sub.original_task_id && <p className="text-xs text-muted-foreground">Corrects: <code className="text-xs">{sub.original_task_id}</code></p>}
                    {sub.review_status === 'pending' && (
                      <div className="space-y-2 pt-2 border-t border-border">
                        <Textarea
                          placeholder="Reviewer notes..."
                          value={reviewNotes[sub.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [sub.id]: e.target.value }))}
                          className="text-sm" rows={2}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => reviewSubmission(sub.id, 'approved')} className="bg-success hover:bg-success/90">
                            <CheckCircle className="h-4 w-4 mr-1" /> Approve
                          </Button>
                          <Button size="sm" onClick={() => reviewSubmission(sub.id, 'published')} variant="default">
                            <Send className="h-4 w-4 mr-1" /> Publish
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

          {/* ─── Product Pipeline Tab ─── */}
          <TabsContent value="pipeline" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  Product Development Pipeline
                </CardTitle>
                <CardDescription>
                  Requests users have made that Glass AI can't currently fulfill — grouped by capability category. These are real demand signals for what to build next.
                </CardDescription>
              </CardHeader>
            </Card>

            {capabilityGaps.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  No capability gaps detected yet. As users interact with Glass AI's chat and request things beyond the current framework, they'll appear here automatically.
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Category breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {gapsByCategory.filter(c => c.count > 0).map(cat => (
                    <Card key={cat.key} className="border-primary/20">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                            {cat.icon}
                            {cat.label}
                          </div>
                          <Badge variant="secondary" className="text-xs">{cat.count} requests</Badge>
                        </div>
                        <ScrollArea className="h-[120px]">
                          <div className="space-y-1.5">
                            {cat.signals.slice(0, 10).map(sig => (
                              <p key={sig.id} className="text-xs text-muted-foreground truncate" title={sig.source_message}>
                                "{sig.source_message}"
                              </p>
                            ))}
                          </div>
                        </ScrollArea>
                        <p className="text-[10px] text-muted-foreground/60 mt-2">
                          Latest: {cat.signals[0] ? new Date(cat.signals[0].created_at).toLocaleDateString() : '—'}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Uncategorized gaps */}
                {uncategorizedGaps.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Other Requests ({uncategorizedGaps.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[200px]">
                        <div className="space-y-2">
                          {uncategorizedGaps.map(sig => (
                            <div key={sig.id} className="p-2 rounded-lg border border-border/50 bg-background/50">
                              <p className="text-xs text-foreground">{sig.source_message}</p>
                              <p className="text-[10px] text-muted-foreground mt-1">{new Date(sig.created_at).toLocaleString()}</p>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* Full timeline */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">All Capability Gap Signals ({capabilityGaps.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[300px]">
                      <div className="space-y-2">
                        {capabilityGaps.map(sig => (
                          <div key={sig.id} className="flex items-start gap-3 p-2.5 rounded-lg border border-border/50">
                            <Lightbulb className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-foreground">{sig.source_message}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-[10px] text-muted-foreground">{new Date(sig.created_at).toLocaleString()}</span>
                                <Badge variant="outline" className="text-[10px]">{Math.round(sig.confidence * 100)}% confidence</Badge>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* ─── Sessions Tab ─── */}
          <TabsContent value="sessions">
            <SessionsPanel />
          </TabsContent>

          {/* ─── Artifacts Tab ─── */}
          <TabsContent value="artifacts">
            <ArtifactsPanel />
          </TabsContent>

          {/* ─── Batch Audit Tab ─── */}
          <TabsContent value="audit" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-primary" />
                  Task Library Quality Audit
                </CardTitle>
                <CardDescription>
                  Run all {CONSUMER_TASK_LIBRARY.length} consumer tasks through the AI and compare input/output alignment.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    onClick={() => runBatchAudit(5)}
                    disabled={auditRunning}
                    variant="outline"
                    size="sm"
                  >
                    {auditRunning ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
                    Test 5 Tasks
                  </Button>
                  <Button
                    onClick={() => runBatchAudit(20)}
                    disabled={auditRunning}
                    variant="outline"
                    size="sm"
                  >
                    Test 20 Tasks
                  </Button>
                  <Button
                    onClick={() => runBatchAudit()}
                    disabled={auditRunning}
                    size="sm"
                  >
                    {auditRunning ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
                    Full Audit ({CONSUMER_TASK_LIBRARY.length} tasks)
                  </Button>
                </div>

                {auditRunning && (
                  <div className="space-y-2">
                    <Progress value={auditProgress} className="h-2" />
                    <p className="text-xs text-muted-foreground">{auditProgress}% complete…</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audit Results Summary */}
            {latestResults.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    Latest Audit Results
                  </CardTitle>
                  <CardDescription>
                    {latestResults.length} tasks · Avg alignment: {avgAlignment}% · {weakResults.length} weak · {errorResults.length} errors
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-2">
                      {latestResults.map(result => (
                        <div
                          key={result.id}
                          className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                            (result.alignment_score || 0) >= 70
                              ? "border-success/20 bg-success/5"
                              : (result.alignment_score || 0) >= 40
                              ? "border-warning/20 bg-warning/5"
                              : "border-destructive/20 bg-destructive/5"
                          }`}
                          onClick={() => setExpandedAudit(expandedAudit === result.id ? null : result.id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-foreground">{result.task_label}</span>
                              <Badge variant="outline" className="text-[10px]">{result.task_category}</Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              {result.status === 'error' ? (
                                <Badge variant="destructive" className="text-[10px]">Error</Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] ${
                                    (result.alignment_score || 0) >= 70 ? "text-success border-success/30" :
                                    (result.alignment_score || 0) >= 40 ? "text-warning border-warning/30" :
                                    "text-destructive border-destructive/30"
                                  }`}
                                >
                                  {result.alignment_score}%
                                </Badge>
                              )}
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            </div>
                          </div>
                          {result.alignment_notes && (
                            <p className="text-xs text-muted-foreground mt-1">{result.alignment_notes}</p>
                          )}

                          {expandedAudit === result.id && (
                            <div className="mt-3 space-y-3 border-t border-border pt-3">
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">Input Steps:</p>
                                <ol className="list-decimal list-inside text-xs text-foreground/80 space-y-0.5">
                                  {(result.input_steps || []).map((step, i) => (
                                    <li key={i}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-muted-foreground mb-1">AI Output:</p>
                                <pre className="text-xs text-foreground/80 whitespace-pre-wrap bg-background/50 rounded p-2 max-h-60 overflow-auto">
                                  {result.output_response?.slice(0, 2000) || "No output"}
                                  {(result.output_response?.length || 0) > 2000 && "…"}
                                </pre>
                              </div>
                              {result.error_message && (
                                <div>
                                  <p className="text-xs font-medium text-destructive mb-1">Error:</p>
                                  <p className="text-xs text-destructive/80">{result.error_message}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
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
                      <Button size="sm" variant="outline"><Eye className="h-4 w-4 mr-1" /> Preview Steps</Button>
                      <Button size="sm" variant="default"><Send className="h-4 w-4 mr-1" /> Publish</Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* ─── Chat Signals Tab ─── */}
          <TabsContent value="signals" className="space-y-3 mt-4">
            {signals.length === 0 ? (
              <Card><CardContent className="p-8 text-center text-muted-foreground">No chat signals captured yet.</CardContent></Card>
            ) : (
              signals.slice(0, 50).map(sig => (
                <Card key={sig.id} className="p-3">
                  <div className="flex items-start gap-3">
                     <div className="mt-0.5">
                      {sig.signal_type === 'sentiment' && sig.signal_value === 'positive' && <ThumbsUp className="h-4 w-4 text-success" />}
                      {sig.signal_type === 'sentiment' && sig.signal_value === 'negative' && <ThumbsDown className="h-4 w-4 text-destructive" />}
                      {sig.signal_type === 'feature_request' && <TrendingUp className="h-4 w-4 text-info" />}
                      {sig.signal_type === 'support_request' && <MessageSquare className="h-4 w-4 text-primary" />}
                      {sig.signal_type === 'bug_report' && <AlertTriangle className="h-4 w-4 text-warning" />}
                      {sig.signal_type === 'capability_gap' && <Lightbulb className="h-4 w-4 text-primary/80" />}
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
          <TabsContent value="tributes" className="mt-6">
            <TributeParticipantsPanel />
          </TabsContent>
          <TabsContent value="errors" className="mt-6">
            <ErrorReportsPanel />
          </TabsContent>
          <TabsContent value="wedges" className="mt-6">
            <WedgeRoadmapPanel />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
