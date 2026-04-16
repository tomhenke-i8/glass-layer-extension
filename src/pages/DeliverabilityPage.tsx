import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Play, ExternalLink, RefreshCw, Mail, Shield, AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Identity {
  id: string;
  email_address: string;
  warming_status: string | null;
  warming_score: number | null;
}

interface Test {
  id: string;
  identity_email: string;
  warming_status: string | null;
  warming_score: number | null;
  test_address: string;
  result_url: string;
  send_status: string;
  send_error: string | null;
  scrape_status: string;
  scrape_error: string | null;
  score: number | null;
  spf_pass: boolean | null;
  dkim_pass: boolean | null;
  dmarc_pass: boolean | null;
  blacklisted: boolean | null;
  scheduled_run: boolean;
  sent_at: string | null;
  scraped_at: string | null;
  created_at: string;
}

interface Schedule {
  id: string;
  identity_id: string;
  cadence: string;
  is_active: boolean;
  last_run_at: string | null;
  next_run_at: string;
}

export default function DeliverabilityPage() {
  const { toast } = useToast();
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [scraping, setScraping] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    const [idRes, testRes, schedRes] = await Promise.all([
      supabase
        .from("email_identities")
        .select("id, email_address, warming_status, warming_score")
        .in("warming_status", ["warming", "warmed", "graduated", "active"])
        .order("warming_score", { ascending: false }),
      supabase
        .from("deliverability_tests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("deliverability_test_schedules").select("*"),
    ]);
    setIdentities(idRes.data || []);
    setTests((testRes.data as Test[]) || []);
    setSchedules((schedRes.data as Schedule[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleSelected = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => setSelectedIds(new Set(identities.map((i) => i.id)));
  const clearAll = () => setSelectedIds(new Set());

  const runTests = async () => {
    if (!selectedIds.size) {
      toast({ title: "Select identities first", variant: "destructive" });
      return;
    }
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("deliverability-test-runner", {
        body: { identity_ids: Array.from(selectedIds) },
      });
      if (error) throw error;
      toast({
        title: `Tests launched: ${data?.tests?.length || 0}`,
        description: "Results will appear in 1-2 minutes after the agent scrapes mail-tester.",
      });
      setSelectedIds(new Set());
      setTimeout(loadAll, 2000);
    } catch (err: any) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  };

  const scrapeNow = async () => {
    setScraping(true);
    try {
      const { data, error } = await supabase.functions.invoke("deliverability-score-scraper", {
        body: { batch: true },
      });
      if (error) throw error;
      toast({ title: `Scraped ${data?.scraped || 0} pending result(s)` });
      await loadAll();
    } catch (err: any) {
      toast({ title: "Scrape failed", description: err.message, variant: "destructive" });
    } finally {
      setScraping(false);
    }
  };

  const updateSchedule = async (identityId: string, cadence: string, isActive: boolean) => {
    const existing = schedules.find((s) => s.identity_id === identityId);
    const userId = (await supabase.auth.getUser()).data.user?.id;
    if (!userId) return;

    if (existing) {
      await supabase
        .from("deliverability_test_schedules")
        .update({ cadence, is_active: isActive })
        .eq("id", existing.id);
    } else {
      await supabase.from("deliverability_test_schedules").insert({
        user_id: userId,
        identity_id: identityId,
        cadence,
        is_active: isActive,
      });
    }
    await loadAll();
  };

  const getScheduleFor = (identityId: string) =>
    schedules.find((s) => s.identity_id === identityId);

  const scoreColor = (score: number | null) => {
    if (score === null) return "text-muted-foreground";
    if (score >= 8) return "text-green-500";
    if (score >= 5) return "text-yellow-500";
    return "text-red-500";
  };

  const statusBadge = (test: Test) => {
    if (test.scrape_status === "complete") return <Badge className="bg-green-500/20 text-green-400">Complete</Badge>;
    if (test.scrape_status === "waiting") return <Badge variant="secondary">Waiting</Badge>;
    if (test.scrape_status === "failed") return <Badge variant="destructive">Scrape failed</Badge>;
    if (test.send_status === "failed") return <Badge variant="destructive">Send failed</Badge>;
    if (test.send_status === "sent") return <Badge variant="secondary">Sent — pending scrape</Badge>;
    return <Badge variant="outline">Pending</Badge>;
  };

  return (
    <div className="container max-w-7xl py-8 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Email Deliverability
          </h1>
          <p className="text-muted-foreground mt-1">
            Test inbox placement for all warming and warmed identities via mail-tester.com
          </p>
        </div>
        <Button onClick={loadAll} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total identities</CardDescription>
            <CardTitle className="text-3xl">{identities.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tests this week</CardDescription>
            <CardTitle className="text-3xl">
              {tests.filter((t) => new Date(t.created_at) > new Date(Date.now() - 7 * 86400000)).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg score (last 30)</CardDescription>
            <CardTitle className={`text-3xl ${scoreColor(
              tests.filter((t) => t.score !== null).slice(0, 30).reduce((s, t, _, a) => s + (t.score || 0) / a.length, 0) || null
            )}`}>
              {tests.filter((t) => t.score !== null).length
                ? (tests.filter((t) => t.score !== null).slice(0, 30).reduce((s, t, _, a) => s + (t.score || 0) / a.length, 0)).toFixed(1)
                : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active schedules</CardDescription>
            <CardTitle className="text-3xl">{schedules.filter((s) => s.is_active).length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="run" className="space-y-4">
        <TabsList>
          <TabsTrigger value="run">Run Tests</TabsTrigger>
          <TabsTrigger value="results">Results ({tests.length})</TabsTrigger>
          <TabsTrigger value="schedules">Schedules</TabsTrigger>
        </TabsList>

        <TabsContent value="run" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Select identities to test</CardTitle>
                  <CardDescription>
                    Each test sends one email through the real production VTB pipeline to a unique mail-tester address.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAll}>
                    Select all
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearAll}>
                    Clear
                  </Button>
                  <Button onClick={runTests} disabled={running || !selectedIds.size}>
                    {running ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                    Run {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Loading…</div>
              ) : !identities.length ? (
                <div className="text-center py-8 text-muted-foreground">
                  No warming/warmed identities found. Set some up in the warming pool first.
                </div>
              ) : (
                <div className="space-y-2">
                  {identities.map((identity) => (
                    <div
                      key={identity.id}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 transition"
                    >
                      <Checkbox
                        checked={selectedIds.has(identity.id)}
                        onCheckedChange={() => toggleSelected(identity.id)}
                      />
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <div className="font-mono text-sm">{identity.email_address}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {identity.warming_status || "unknown"}
                          </Badge>
                          {identity.warming_score !== null && (
                            <span className="text-xs text-muted-foreground">
                              Score: {identity.warming_score}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Latest 100 tests. Scraper polls automatically, or trigger manually after sending.
            </p>
            <Button variant="outline" size="sm" onClick={scrapeNow} disabled={scraping}>
              {scraping ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
              Scrape pending
            </Button>
          </div>
          <div className="space-y-2">
            {!tests.length ? (
              <Card>
                <CardContent className="text-center py-8 text-muted-foreground">
                  No tests yet. Run your first test from the "Run Tests" tab.
                </CardContent>
              </Card>
            ) : (
              tests.map((test) => (
                <Card key={test.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-sm truncate">{test.identity_email}</span>
                          {statusBadge(test)}
                          {test.scheduled_run && (
                            <Badge variant="outline" className="text-xs">scheduled</Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(test.created_at), { addSuffix: true })}
                          {test.send_error && <span className="text-red-400 ml-2">· {test.send_error}</span>}
                          {test.scrape_error && <span className="text-red-400 ml-2">· {test.scrape_error}</span>}
                        </div>
                        {test.score !== null && (
                          <div className="flex items-center gap-3 mt-2 text-xs">
                            <span className="flex items-center gap-1">
                              {test.spf_pass ? <CheckCircle2 className="h-3 w-3 text-green-500" /> : <AlertTriangle className="h-3 w-3 text-red-500" />}
                              SPF
                            </span>
                            <span className="flex items-center gap-1">
                              {test.dkim_pass ? <CheckCircle2 className="h-3 w-3 text-green-500" /> : <AlertTriangle className="h-3 w-3 text-red-500" />}
                              DKIM
                            </span>
                            <span className="flex items-center gap-1">
                              {test.dmarc_pass ? <CheckCircle2 className="h-3 w-3 text-green-500" /> : <AlertTriangle className="h-3 w-3 text-red-500" />}
                              DMARC
                            </span>
                            {test.blacklisted !== null && (
                              <span className="flex items-center gap-1">
                                {!test.blacklisted ? <CheckCircle2 className="h-3 w-3 text-green-500" /> : <AlertTriangle className="h-3 w-3 text-red-500" />}
                                Blacklist clean
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {test.score !== null && (
                          <div className="text-right">
                            <div className={`text-2xl font-bold ${scoreColor(test.score)}`}>
                              {test.score.toFixed(1)}
                            </div>
                            <div className="text-xs text-muted-foreground">/ 10</div>
                          </div>
                        )}
                        <Button variant="ghost" size="sm" asChild>
                          <a href={test.result_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Per-identity test schedules</CardTitle>
              <CardDescription>
                Set how often each identity gets tested. Scheduled runs execute hourly via cron.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {identities.map((identity) => {
                const sched = getScheduleFor(identity.id);
                const cadence = sched?.cadence || "off";
                const active = sched?.is_active ?? false;
                return (
                  <div
                    key={identity.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-sm">{identity.email_address}</div>
                      {sched?.last_run_at && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Last run: {formatDistanceToNow(new Date(sched.last_run_at), { addSuffix: true })}
                          {" · "}Next: {formatDistanceToNow(new Date(sched.next_run_at), { addSuffix: true })}
                        </div>
                      )}
                    </div>
                    <Select
                      value={cadence}
                      onValueChange={(val) => updateSchedule(identity.id, val, val !== "off")}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="off">Off</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="biweekly">Biweekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                    <Switch
                      checked={active}
                      onCheckedChange={(checked) => updateSchedule(identity.id, cadence === "off" ? "weekly" : cadence, checked)}
                      disabled={cadence === "off"}
                    />
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
