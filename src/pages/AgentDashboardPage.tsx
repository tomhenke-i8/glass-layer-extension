import { usePageTitle } from "@/hooks/usePageTitle";
import { VerifyEmailGate } from "@/components/VerifyEmailGate";
import CreatorAuditTrigger from "@/components/agent/CreatorAuditTrigger";
import BatchAuditRunner from "@/components/agent/BatchAuditRunner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Bot, CheckCircle2, XCircle, Clock, Loader2, Zap, TrendingUp,
  Activity, BarChart3, ArrowRight, Play, Pause, AlertTriangle
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

export default function AgentDashboardPage() {
  usePageTitle("Agent Operations");
  const { user } = useAuth();

  // Fetch all runs (active + completed)
  const { data: allRuns = [], isLoading } = useQuery({
    queryKey: ["agent-ops-dashboard", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("agent_runs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(200);
      return data || [];
    },
    enabled: !!user,
    refetchInterval: 60_000, // was 10s — reduce when live
  });

  const activeRuns = allRuns.filter(r =>
    ["planning", "executing", "awaiting_consent", "paused"].includes(r.status)
  );
  const completedRuns = allRuns.filter(r => r.status === "completed");
  const failedRuns = allRuns.filter(r => r.status === "failed");
  const cancelledRuns = allRuns.filter(r => r.status === "cancelled");

  const successRate = allRuns.length > 0
    ? Math.round((completedRuns.length / (completedRuns.length + failedRuns.length || 1)) * 100)
    : 0;

  const avgDuration = completedRuns.length > 0
    ? Math.round(
        completedRuns.reduce((sum, r) => {
          if (!r.completed_at) return sum;
          return sum + (new Date(r.completed_at).getTime() - new Date(r.started_at).getTime()) / 1000;
        }, 0) / completedRuns.length
      )
    : 0;

  const totalStepsExecuted = allRuns.reduce((sum, r) => sum + (r.current_step || 0), 0);

  // Chart data: runs by day (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  const runsByDay = last7Days.map(day => {
    const dayRuns = allRuns.filter(r => r.created_at?.startsWith(day));
    return {
      day: new Date(day).toLocaleDateString("en-US", { weekday: "short" }),
      completed: dayRuns.filter(r => r.status === "completed").length,
      failed: dayRuns.filter(r => r.status === "failed").length,
    };
  });

  // Status distribution for pie
  const statusData = [
    { name: "Completed", value: completedRuns.length, color: "hsl(var(--primary))" },
    { name: "Failed", value: failedRuns.length, color: "hsl(var(--destructive))" },
    { name: "Cancelled", value: cancelledRuns.length, color: "hsl(var(--muted-foreground))" },
    { name: "Active", value: activeRuns.length, color: "hsl(142, 76%, 36%)" },
  ].filter(d => d.value > 0);

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-4 flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <VerifyEmailGate featureLabel="Agent Operations" softGate={false}>
    <div className="container mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Agent Operations</h1>
          <p className="text-sm text-muted-foreground">Live status, performance, and execution history</p>
        </div>
        <Link to="/agent">
          <Button size="sm" className="gap-1.5 text-xs">
            <Play className="h-3.5 w-3.5" />
            Launch Agent
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Activity className="h-3.5 w-3.5" />
              Total Runs
            </div>
            <p className="text-2xl font-bold text-foreground">{allRuns.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <TrendingUp className="h-3.5 w-3.5" />
              Success Rate
            </div>
            <p className="text-2xl font-bold text-primary">{successRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Clock className="h-3.5 w-3.5" />
              Avg Duration
            </div>
            <p className="text-2xl font-bold text-foreground">{formatDuration(avgDuration)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Zap className="h-3.5 w-3.5" />
              Steps Executed
            </div>
            <p className="text-2xl font-bold text-foreground">{totalStepsExecuted}</p>
          </CardContent>
        </Card>
      </div>

      {/* Creator Audit Quick Launch */}
      <CreatorAuditTrigger />

      {/* Active Runs */}
      {activeRuns.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
              </span>
              Live Agents ({activeRuns.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activeRuns.map(run => (
              <div key={run.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 border border-border/30">
                <Bot className="h-4 w-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{run.goal}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Progress value={(run.current_step / (run.total_steps || 1)) * 100} className="h-1.5 flex-1" />
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {run.current_step}/{run.total_steps}
                    </span>
                  </div>
                </div>
                <Badge variant={run.status === "awaiting_consent" ? "destructive" : "outline"} className="text-[9px] shrink-0">
                  {run.status === "awaiting_consent" ? "Needs Approval" : run.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Runs by Day */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Runs (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            {allRuns.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-xs text-muted-foreground">
                No data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={runsByDay}>
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  />
                  <Bar dataKey="completed" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="failed" fill="hsl(var(--destructive))" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-xs text-muted-foreground">
                No data yet
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={120} height={120}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" cx="50%" cy="50%" innerRadius={30} outerRadius={50} paddingAngle={2}>
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5">
                  {statusData.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-muted-foreground">{d.name}</span>
                      <span className="font-semibold text-foreground">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Completed Runs */}
      <Card>
        <CardHeader className="pb-2 flex-row items-center justify-between">
          <CardTitle className="text-sm">Recent Completions</CardTitle>
          <Link to="/agent" className="text-xs text-primary hover:underline flex items-center gap-1">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>
        <CardContent>
          {completedRuns.length === 0 && failedRuns.length === 0 ? (
            <div className="py-8 text-center">
              <Bot className="h-8 w-8 mx-auto text-muted-foreground/30" />
              <p className="text-xs text-muted-foreground mt-2">No completed runs yet</p>
            </div>
          ) : (
            <ScrollArea className="max-h-64">
              <div className="space-y-1.5">
                {allRuns
                  .filter(r => ["completed", "failed"].includes(r.status))
                  .slice(0, 10)
                  .map(run => (
                    <div key={run.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-secondary/30 transition-colors">
                      {run.status === "completed" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
                      )}
                      <span className="text-xs text-foreground truncate flex-1">{run.goal}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {run.current_step}/{run.total_steps} steps
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(run.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
      {/* Batch Audit Runner */}
      <BatchAuditRunner />
    </div>
    </VerifyEmailGate>
  );
}
