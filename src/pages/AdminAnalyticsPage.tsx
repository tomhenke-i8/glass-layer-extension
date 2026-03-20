import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { BarChart3, Users, Activity, ShieldCheck, TrendingUp, Loader2, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { format, subDays, startOfDay } from "date-fns";
import PipelineDiagnostics from "@/components/admin/PipelineDiagnostics";
import FlowValidator from "@/components/admin/FlowValidator";

interface DailyMetric {
  date: string;
  sessions: number;
  events: number;
}

const CHART_COLORS = [
  "hsl(174, 72%, 50%)",
  "hsl(38, 92%, 55%)",
  "hsl(152, 60%, 48%)",
  "hsl(0, 72%, 55%)",
  "hsl(220, 60%, 60%)",
];

export default function AdminAnalyticsPage() {
  const { user } = useAuth();
  usePageTitle("Analytics");
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSessions: 0,
    totalMemories: 0,
    totalReports: 0,
    avgSessionDuration: 0,
  });
  const [dailyData, setDailyData] = useState<DailyMetric[]>([]);
  const [eventBreakdown, setEventBreakdown] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    if (!user) return;
    loadAnalytics();
  }, [user]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const thirtyDaysAgo = subDays(new Date(), 30).toISOString();

      // Parallel data fetches
      const [sessionsRes, memoriesRes, reportsRes, eventsRes] = await Promise.all([
        supabase.from("coaching_sessions").select("created_at, duration_seconds").eq("user_id", user!.id),
        supabase.from("behavioral_memory").select("id").eq("user_id", user!.id),
        supabase.from("daily_reports").select("id").eq("user_id", user!.id),
        supabase.from("usage_events").select("event_type, created_at").eq("user_id", user!.id).gte("created_at", thirtyDaysAgo),
      ]);

      const sessions = sessionsRes.data || [];
      const avgDuration = sessions.length > 0
        ? Math.round(sessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / sessions.length)
        : 0;

      setStats({
        totalSessions: sessions.length,
        totalMemories: memoriesRes.data?.length || 0,
        totalReports: reportsRes.data?.length || 0,
        avgSessionDuration: avgDuration,
      });

      // Build daily chart data
      const dailyMap = new Map<string, DailyMetric>();
      for (let i = 29; i >= 0; i--) {
        const d = format(subDays(new Date(), i), "MMM dd");
        dailyMap.set(d, { date: d, sessions: 0, events: 0 });
      }

      sessions.forEach((s) => {
        const d = format(new Date(s.created_at), "MMM dd");
        const entry = dailyMap.get(d);
        if (entry) entry.sessions++;
      });

      (eventsRes.data || []).forEach((e) => {
        const d = format(new Date(e.created_at), "MMM dd");
        const entry = dailyMap.get(d);
        if (entry) entry.events++;
      });

      setDailyData(Array.from(dailyMap.values()));

      // Event type breakdown
      const typeMap = new Map<string, number>();
      (eventsRes.data || []).forEach((e) => {
        typeMap.set(e.event_type, (typeMap.get(e.event_type) || 0) + 1);
      });
      setEventBreakdown(Array.from(typeMap.entries()).map(([name, value]) => ({ name, value })));
    } catch (err) {
      console.error("Analytics load error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const statCards = [
    { label: "Total Sessions", value: stats.totalSessions, icon: Activity, color: "text-primary" },
    { label: "Memories Captured", value: stats.totalMemories, icon: ShieldCheck, color: "text-accent" },
    { label: "Reports Generated", value: stats.totalReports, icon: BarChart3, color: "text-[hsl(var(--success))]" },
    { label: "Avg Duration", value: `${stats.avgSessionDuration}s`, icon: TrendingUp, color: "text-primary" },
  ];

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Analytics Dashboard</h2>
        <p className="text-muted-foreground mt-1">Usage metrics and engagement trends</p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label} className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <s.icon className={`h-5 w-5 ${s.color} opacity-70`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sessions over time */}
      <Card className="border-border/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            Sessions & Events (30 days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={4} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="sessions" fill="hsl(174, 72%, 50%)" radius={[4, 4, 0, 0]} name="Sessions" />
                <Bar dataKey="events" fill="hsl(38, 92%, 55%)" radius={[4, 4, 0, 0]} name="Events" opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Event breakdown */}
      {eventBreakdown.length > 0 && (
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Event Type Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={eventBreakdown}
                    cx="50%"
                    cy="50%"
                    outerRadius={70}
                    dataKey="value"
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}
                  >
                    {eventBreakdown.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}
      {/* Diagnostics */}
      <div className="grid gap-4 md:grid-cols-2">
        <PipelineDiagnostics />
        <FlowValidator />
      </div>
    </div>
  );
}
