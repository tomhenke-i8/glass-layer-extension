/**
 * Broker Analytics Summary Card
 * Compact KPI view: Sent, Opened, Meetings Booked
 */
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Send, Eye, CalendarCheck, TrendingUp, Loader2 } from "lucide-react";

export default function BrokerAnalyticsSummary() {
  const { user } = useAuth();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["broker-analytics-summary", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const supabase = await initSafeSupabase();
      if (!supabase) return null;

      const [trackingRes, bookingsRes] = await Promise.all([
        supabase
          .from("email_tracking")
          .select("sent_at, opened_at")
          .eq("user_id", user.id)
          .not("sent_at", "is", null),
        supabase
          .from("bookings")
          .select("id")
          .eq("user_id", user.id),
      ]);

      const tracking = trackingRes.data || [];
      const bookings = bookingsRes.data || [];

      const sent = tracking.length;
      const opened = tracking.filter(t => t.opened_at).length;
      const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;

      return {
        sent,
        opened,
        openRate,
        meetingsBooked: bookings.length,
      };
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (!stats || (stats.sent === 0 && stats.meetingsBooked === 0)) {
    return null; // Don't show if no data yet
  }

  const kpis = [
    { label: "Emails Sent", value: stats.sent, icon: Send, color: "text-primary" },
    { label: "Open Rate", value: `${stats.openRate}%`, icon: Eye, color: "text-blue-400" },
    { label: "Meetings Booked", value: stats.meetingsBooked, icon: CalendarCheck, color: "text-emerald-400" },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          Your Performance
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-4">
          {kpis.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="text-center">
              <div className="flex justify-center mb-1">
                <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
              </div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              <p className="text-[10px] text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
