import { useState, useMemo } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Eye, MousePointerClick, TrendingUp, Activity } from "lucide-react";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(142 71% 45%)",
  "hsl(38 92% 50%)",
  "hsl(0 84% 60%)",
  "hsl(262 83% 58%)",
];

type TimeRange = "24h" | "7d" | "30d" | "all";

export default function MetricsPage() {
  usePageTitle("Metrics");
  const [range, setRange] = useState<TimeRange>("7d");

  const rangeFilter = useMemo(() => {
    const now = new Date();
    if (range === "24h") return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    if (range === "7d") return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    if (range === "30d") return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    return "2020-01-01T00:00:00Z";
  }, [range]);

  const { data: metrics = [], isLoading } = useQuery({
    queryKey: ["user_metrics", range],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_metrics")
        .select("*")
        .gte("created_at", rangeFilter)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data || [];
    },
    refetchInterval: 5 * 60_000, // was 30s — reduce when live
  });

  // Computed stats
  const totalEvents = metrics.length;
  const pageViews = metrics.filter((m: any) => m.event_type === "page_view").length;
  const uniqueUsers = new Set(metrics.map((m: any) => m.user_id)).size;
  const signups = metrics.filter((m: any) => m.event_type === "signup").length;

  // Daily trend
  const dailyTrend = useMemo(() => {
    const days: Record<string, { views: number; events: number; users: Set<string> }> = {};
    const daysCount = range === "24h" ? 1 : range === "7d" ? 7 : range === "30d" ? 30 : 90;
    const now = new Date();
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      days[key] = { views: 0, events: 0, users: new Set() };
    }
    metrics.forEach((m: any) => {
      const key = m.created_at?.split("T")[0];
      if (days[key]) {
        days[key].events++;
        days[key].users.add(m.user_id);
        if (m.event_type === "page_view") days[key].views++;
      }
    });
    return Object.entries(days).map(([date, v]) => ({
      date: new Date(date).toLocaleDateString("en", { month: "short", day: "numeric" }),
      "Page Views": v.views,
      "Unique Users": v.users.size,
      "Total Events": v.events,
    }));
  }, [metrics, range]);

  // Top pages
  const topPages = useMemo(() => {
    const counts: Record<string, number> = {};
    metrics
      .filter((m: any) => m.event_type === "page_view" && m.page_path)
      .forEach((m: any) => {
        counts[m.page_path] = (counts[m.page_path] || 0) + 1;
      });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([path, count]) => ({ path, count }));
  }, [metrics]);

  // Event type breakdown
  const eventBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    metrics.forEach((m: any) => {
      counts[m.event_type] = (counts[m.event_type] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name: name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      value,
    }));
  }, [metrics]);

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Metrics</h1>
          <p className="text-sm text-muted-foreground">Live user activity tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1 text-xs">
            <Activity className="h-3 w-3 text-success animate-pulse" /> Live
          </Badge>
          <Select value={range} onValueChange={(v) => setRange(v as TimeRange)}>
            <SelectTrigger className="w-28 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">24 hours</SelectItem>
              <SelectItem value="7d">7 days</SelectItem>
              <SelectItem value="30d">30 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Eye} label="Page Views" value={pageViews} loading={isLoading} />
        <StatCard icon={Users} label="Unique Users" value={uniqueUsers} loading={isLoading} />
        <StatCard icon={MousePointerClick} label="Total Events" value={totalEvents} loading={isLoading} />
        <StatCard icon={TrendingUp} label="Signups" value={signups} loading={isLoading} />
      </div>

      {/* Trend chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Activity Trend</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {dailyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="Page Views" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Unique Users" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              No data yet — events will appear as users interact
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Top pages */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Top Pages</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {topPages.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topPages} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="path" width={100} tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">No page views yet</div>
            )}
          </CardContent>
        </Card>

        {/* Event breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Event Types</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {eventBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={eventBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45} paddingAngle={3}>
                    {eventBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">No events yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent events table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Recent Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Time</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Event</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Page</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">User</th>
                </tr>
              </thead>
              <tbody>
                {metrics.slice(0, 20).map((m: any) => (
                  <tr key={m.id} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                      {new Date(m.created_at).toLocaleString("en", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="py-1.5 px-2">
                      <Badge variant="secondary" className="text-[10px]">{m.event_type}</Badge>
                    </td>
                    <td className="py-1.5 px-2 font-mono text-muted-foreground">{m.page_path || "—"}</td>
                    <td className="py-1.5 px-2 font-mono text-muted-foreground truncate max-w-[100px]">{m.user_id?.slice(0, 8)}…</td>
                  </tr>
                ))}
                {metrics.length === 0 && (
                  <tr><td colSpan={4} className="py-8 text-center text-muted-foreground">Waiting for first events…</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, loading }: { icon: React.ElementType; label: string; value: number; loading: boolean }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="h-4 w-4 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-bold text-foreground">
            {loading ? "…" : value.toLocaleString()}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
