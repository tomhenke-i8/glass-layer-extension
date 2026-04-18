import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Loader2, Play, ShieldAlert, TrendingUp, TrendingDown, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

interface Scenario {
  id: string;
  scenario_key: string;
  name: string;
  category: string;
  feature_area: string;
  is_active: boolean;
}

interface Batch {
  id: string;
  status: string;
  total_scenarios: number;
  pass_count: number;
  partial_count: number;
  fail_count: number;
  pass_rate: number | null;
  notes: string | null;
  started_at: string;
  completed_at: string | null;
}

interface Run {
  id: string;
  scenario_key_snapshot: string;
  feature_area_snapshot: string;
  status: string;
  verdict: string | null;
  score: number | null;
  judge_reasoning: string | null;
  agent_output: string | null;
  judge_must_have_misses: string[] | null;
  latency_ms: number | null;
  error_message: string | null;
}

const verdictColor = (v: string | null) => {
  if (v === "pass") return "default";
  if (v === "partial") return "secondary";
  if (v === "fail") return "destructive";
  return "outline";
};

const verdictIcon = (v: string | null) => {
  if (v === "pass") return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (v === "partial") return <AlertCircle className="h-4 w-4 text-yellow-500" />;
  if (v === "fail") return <XCircle className="h-4 w-4 text-red-500" />;
  return <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />;
};

export default function EvalsPage() {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [grantingAdmin, setGrantingAdmin] = useState(false);

  // Check admin status
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) {
        console.error(error);
        setIsAdmin(false);
        return;
      }
      setIsAdmin(!!data);
    })();
  }, [user]);

  // Load data
  const reload = async () => {
    setLoading(true);
    const [scenRes, batchRes] = await Promise.all([
      supabase.from("eval_scenarios").select("*").order("feature_area").order("scenario_key"),
      supabase.from("eval_batches").select("*").order("started_at", { ascending: false }).limit(20),
    ]);
    if (scenRes.data) setScenarios(scenRes.data as Scenario[]);
    if (batchRes.data) {
      setBatches(batchRes.data as Batch[]);
      if (batchRes.data[0] && !selectedBatch) setSelectedBatch(batchRes.data[0] as Batch);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isAdmin) reload();
  }, [isAdmin]);

  // Load runs when batch selected
  useEffect(() => {
    if (!selectedBatch) return;
    (async () => {
      const { data } = await supabase
        .from("eval_runs")
        .select("*")
        .eq("batch_id", selectedBatch.id)
        .order("feature_area_snapshot")
        .order("scenario_key_snapshot");
      if (data) setRuns(data as Run[]);
    })();

    // Subscribe to live updates
    const suffix = Math.random().toString(36).slice(2, 10);
    const channel = supabase
      .channel(`eval-runs-${selectedBatch.id}-${suffix}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "eval_runs", filter: `batch_id=eq.${selectedBatch.id}` },
        () => {
          supabase
            .from("eval_runs")
            .select("*")
            .eq("batch_id", selectedBatch.id)
            .order("feature_area_snapshot")
            .order("scenario_key_snapshot")
            .then(({ data }) => data && setRuns(data as Run[]));
        },
      )
      .subscribe();
    const batchChannel = supabase
      .channel(`eval-batch-${selectedBatch.id}-${suffix}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "eval_batches", filter: `id=eq.${selectedBatch.id}` },
        (payload) => setSelectedBatch(payload.new as Batch),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(batchChannel);
    };
  }, [selectedBatch?.id]);

  const grantSelfAdmin = async () => {
    if (!user) return;
    setGrantingAdmin(true);
    // Allow self-grant ONLY if no admin exists yet (first-admin bootstrap)
    const { count } = await supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
    if ((count ?? 0) > 0) {
      toast.error("Admin already exists. Ask an existing admin to grant you the role.");
      setGrantingAdmin(false);
      return;
    }
    const { error } = await supabase.from("user_roles").insert({ user_id: user.id, role: "admin" });
    if (error) {
      toast.error(`Failed to grant admin: ${error.message}`);
    } else {
      toast.success("You are now an admin. Reloading…");
      setIsAdmin(true);
    }
    setGrantingAdmin(false);
  };

  const startBatch = async (scenarioIds?: string[], notes?: string) => {
    setRunning(true);
    const body: Record<string, unknown> = {};
    if (scenarioIds && scenarioIds.length) body.scenario_ids = scenarioIds;
    if (notes) body.notes = notes;
    const { data, error } = await supabase.functions.invoke("run-eval-batch", { body });
    if (error) {
      toast.error(`Failed to start: ${error.message}`);
      setRunning(false);
      return;
    }
    toast.success(`Started batch with ${data.total} scenarios. Results stream in live.`);
    // Clear current view immediately so counters reset to 0 while new runs stream in
    setRuns([]);
    // Fetch the newly-created batch and select it (don't rely on reload's "only if none selected" guard)
    if (data?.batch_id) {
      const { data: newBatch } = await supabase
        .from("eval_batches")
        .select("*")
        .eq("id", data.batch_id)
        .single();
      if (newBatch) setSelectedBatch(newBatch as Batch);
    }
    await reload();
    setRunning(false);
  };

  const runAll = () => startBatch();

  const rerunFailed = async () => {
    if (!selectedBatch) return;
    // Map current runs' scenario_key_snapshot back to scenario IDs via the scenarios list
    const failedKeys = new Set(
      runs.filter((r) => r.verdict === "fail" || r.verdict === "partial").map((r) => r.scenario_key_snapshot),
    );
    const ids = scenarios.filter((s) => failedKeys.has(s.scenario_key) && s.is_active).map((s) => s.id);
    if (ids.length === 0) {
      toast.info("No failed or partial scenarios to re-run.");
      return;
    }
    await startBatch(ids, `Re-run of ${ids.length} failed/partial from ${new Date(selectedBatch.started_at).toLocaleString()}`);
  };

  const failedPartialCount = runs.filter((r) => r.verdict === "fail" || r.verdict === "partial").length;

  if (isAdmin === null) {
    return (
      <div className="container py-8">
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container py-8 max-w-2xl">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-yellow-500" />
              <CardTitle>Admin access required</CardTitle>
            </div>
            <CardDescription>
              The /admin/evals dashboard is restricted to admin users. If you are the first admin (no admins exist
              yet), use the bootstrap button below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={grantSelfAdmin} disabled={grantingAdmin}>
              {grantingAdmin ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Grant myself admin (bootstrap)
            </Button>
            <p className="text-xs text-muted-foreground mt-3">
              This only works if no admin exists yet. After the first admin is created, additional admins must be added
              by an existing admin.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Group runs by feature
  const runsByFeature = runs.reduce<Record<string, Run[]>>((acc, r) => {
    acc[r.feature_area_snapshot] = acc[r.feature_area_snapshot] || [];
    acc[r.feature_area_snapshot].push(r);
    return acc;
  }, {});

  const featurePassRates = Object.entries(runsByFeature).map(([feature, fRuns]) => {
    const completed = fRuns.filter((r) => r.verdict);
    const pass = completed.filter((r) => r.verdict === "pass").length;
    return { feature, pass, total: completed.length, rate: completed.length ? (pass / completed.length) * 100 : 0 };
  });

  // Trend: prior batch comparison
  const priorBatch = batches.find((b) => b.id !== selectedBatch?.id && b.status === "completed");
  const trend = selectedBatch?.pass_rate != null && priorBatch?.pass_rate != null
    ? selectedBatch.pass_rate - priorBatch.pass_rate
    : null;

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Eval Dashboard</h1>
          <p className="text-muted-foreground">
            {scenarios.length} scenarios · {scenarios.filter((s) => s.is_active).length} active · {batches.length} runs
            recorded
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={rerunFailed}
            disabled={running || failedPartialCount === 0}
            size="lg"
            variant="outline"
          >
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
            Re-run failed only{failedPartialCount > 0 ? ` (${failedPartialCount})` : ""}
          </Button>
          <Button onClick={runAll} disabled={running} size="lg">
            {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
            Run all scenarios
          </Button>
        </div>
      </div>

      {/* Current batch overview */}
      {selectedBatch && (() => {
        const livePass = runs.filter((r) => r.verdict === "pass").length;
        const livePartial = runs.filter((r) => r.verdict === "partial").length;
        const liveFail = runs.filter((r) => r.verdict === "fail").length;
        const completed = livePass + livePartial + liveFail;
        const total = selectedBatch.total_scenarios || runs.length || 0;
        const isRunning = selectedBatch.status === "running" || (total > 0 && completed < total);
        const liveRate = completed > 0 ? (livePass / completed) * 100 : null;
        return (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Latest batch · {new Date(selectedBatch.started_at).toLocaleString()}
                  {isRunning ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Running {completed}/{total}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-500/10 text-green-500">
                      ✓ Complete
                    </span>
                  )}
                </CardTitle>
                <CardDescription>
                  Status: <span className="font-medium">{selectedBatch.status}</span>
                  {selectedBatch.notes ? ` · ${selectedBatch.notes}` : ""}
                </CardDescription>
              </div>
              {trend !== null && !isRunning && (
                <div className={`flex items-center gap-1 text-sm font-medium ${trend >= 0 ? "text-green-500" : "text-red-500"}`}>
                  {trend >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                  {trend >= 0 ? "+" : ""}{trend.toFixed(1)}% vs prior
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <div className="text-3xl font-bold">
                  {liveRate != null ? `${liveRate.toFixed(1)}%` : "—"}
                </div>
                <div className="text-xs text-muted-foreground">Pass rate {isRunning && completed < total ? "(so far)" : ""}</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-green-500">{livePass}</div>
                <div className="text-xs text-muted-foreground">Pass</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-yellow-500">{livePartial}</div>
                <div className="text-xs text-muted-foreground">Partial</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-red-500">{liveFail}</div>
                <div className="text-xs text-muted-foreground">Fail</div>
              </div>
            </div>
          </CardContent>
        </Card>
        );
      })()}

      <Tabs defaultValue="results">
        <TabsList>
          <TabsTrigger value="results">Results</TabsTrigger>
          <TabsTrigger value="features">By feature</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="scenarios">Scenarios ({scenarios.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="space-y-2">
          {loading && <Skeleton className="h-64 w-full" />}
          {!loading && runs.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No runs yet for this batch. Click "Run all scenarios" above.
              </CardContent>
            </Card>
          )}
          {runs.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {verdictIcon(r.verdict)}
                      <span className="font-medium truncate">{r.scenario_key_snapshot}</span>
                      <Badge variant="outline" className="text-xs">{r.feature_area_snapshot}</Badge>
                    </div>
                    {r.judge_reasoning && (
                      <p className="text-sm text-muted-foreground">{r.judge_reasoning}</p>
                    )}
                    {r.judge_must_have_misses && r.judge_must_have_misses.length > 0 && (
                      <div className="mt-2 text-xs text-red-500">
                        Missed: {r.judge_must_have_misses.join(" · ")}
                      </div>
                    )}
                    {r.error_message && (
                      <div className="mt-2 text-xs text-red-500">Error: {r.error_message}</div>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant={verdictColor(r.verdict) as any}>
                      {r.verdict ?? r.status}
                      {r.score != null ? ` · ${Math.round(r.score)}` : ""}
                    </Badge>
                    {r.latency_ms != null && (
                      <div className="text-xs text-muted-foreground mt-1">{(r.latency_ms / 1000).toFixed(1)}s</div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="features" className="space-y-2">
          {featurePassRates.map((f) => (
            <Card key={f.feature}>
              <CardContent className="py-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{f.feature}</div>
                  <div className="text-xs text-muted-foreground">{f.pass}/{f.total} passed</div>
                </div>
                <div className="text-2xl font-bold">{f.rate.toFixed(0)}%</div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="history" className="space-y-2">
          {batches.map((b) => (
            <Card
              key={b.id}
              className={`cursor-pointer ${b.id === selectedBatch?.id ? "border-primary" : ""}`}
              onClick={() => setSelectedBatch(b)}
            >
              <CardContent className="py-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{new Date(b.started_at).toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">
                    {b.status} · {b.total_scenarios} scenarios
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">{b.pass_rate != null ? `${b.pass_rate.toFixed(1)}%` : "—"}</div>
                  <div className="text-xs text-muted-foreground">
                    {b.pass_count}P · {b.partial_count}~ · {b.fail_count}F
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-2">
          {scenarios.map((s) => (
            <Card key={s.id}>
              <CardContent className="py-4 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="font-medium truncate">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.scenario_key}</div>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{s.feature_area}</Badge>
                  <Badge variant="secondary">{s.category}</Badge>
                  {!s.is_active && <Badge variant="destructive">inactive</Badge>}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        <Link to="/" className="underline">Home</Link>
        {" · "}Built-in eval system. All results persist permanently for trend tracking.
      </p>
    </div>
  );
}
