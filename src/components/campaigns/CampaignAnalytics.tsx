import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import { Send, Eye, Reply, AlertTriangle, MousePointerClick, TrendingUp } from "lucide-react";

export default function CampaignAnalytics() {
  const { user } = useAuth();

  const { data: tracking = [] } = useQuery({
    queryKey: ["email-tracking-analytics", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("email_tracking")
        .select("*")
        .eq("user_id", user.id)
        .order("sent_at", { ascending: false })
        .limit(1000);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: campaigns = [] } = useQuery({
    queryKey: ["campaigns-analytics", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("email_campaigns")
        .select("id, name, emails_sent, emails_opened, emails_replied, emails_bounced, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  // Aggregate stats
  const totalSent = tracking.filter(t => t.sent_at).length;
  const totalOpened = tracking.filter(t => t.opened_at).length;
  const totalClicked = tracking.filter(t => t.clicked_at).length;
  const totalBounced = tracking.filter(t => t.bounced_at).length;
  const totalReplied = tracking.filter(t => (t.metadata as any)?.replied).length;

  const openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0;
  const clickRate = totalSent > 0 ? Math.round((totalClicked / totalSent) * 100) : 0;
  const bounceRate = totalSent > 0 ? Math.round((totalBounced / totalSent) * 100) : 0;

  // Daily send volume (last 14 days)
  const last14Days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return d.toISOString().split("T")[0];
  });

  const dailyData = last14Days.map(day => {
    const dayTracking = tracking.filter(t => t.sent_at?.startsWith(day));
    return {
      day: new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      sent: dayTracking.length,
      opened: dayTracking.filter(t => t.opened_at).length,
      clicked: dayTracking.filter(t => t.clicked_at).length,
    };
  });

  // Per-campaign performance
  const campaignData = campaigns.slice(0, 8).map((c: any) => ({
    name: c.name.length > 20 ? c.name.slice(0, 20) + "…" : c.name,
    sent: c.emails_sent || 0,
    opened: c.emails_opened || 0,
    replied: c.emails_replied || 0,
    bounced: c.emails_bounced || 0,
  }));

  // Delivery breakdown for pie chart
  const deliveryData = [
    { name: "Delivered", value: totalSent - totalBounced, color: "hsl(var(--primary))" },
    { name: "Bounced", value: totalBounced, color: "hsl(var(--destructive))" },
  ].filter(d => d.value > 0);

  const kpis = [
    { label: "Emails Sent", value: totalSent, icon: Send, color: "text-primary" },
    { label: "Open Rate", value: `${openRate}%`, icon: Eye, color: "text-blue-500" },
    { label: "Click Rate", value: `${clickRate}%`, icon: MousePointerClick, color: "text-green-500" },
    { label: "Bounce Rate", value: `${bounceRate}%`, icon: AlertTriangle, color: bounceRate > 5 ? "text-destructive" : "text-muted-foreground" },
  ];

  if (totalSent === 0 && campaigns.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <TrendingUp className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-semibold text-foreground">No email data yet</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Analytics will appear here once you start sending campaigns.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {kpis.map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Daily send volume */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Send Volume (14 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={dailyData}>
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
                <Area type="monotone" dataKey="sent" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/0.15)" />
                <Area type="monotone" dataKey="opened" stroke="hsl(210, 76%, 50%)" fill="hsl(210, 76%, 50%, 0.1)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Delivery breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Delivery Health</CardTitle>
          </CardHeader>
          <CardContent>
            {deliveryData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center text-xs text-muted-foreground">No data</div>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width={140} height={140}>
                  <PieChart>
                    <Pie data={deliveryData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3}>
                      {deliveryData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {deliveryData.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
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

      {/* Per-campaign comparison */}
      {campaignData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={campaignData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={120} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="sent" fill="hsl(var(--primary))" radius={[0, 3, 3, 0]} />
                <Bar dataKey="opened" fill="hsl(210, 76%, 50%)" radius={[0, 3, 3, 0]} />
                <Bar dataKey="replied" fill="hsl(142, 76%, 36%)" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
