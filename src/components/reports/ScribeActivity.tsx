import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, Activity, Globe, Clock } from "lucide-react";

interface ScribeEvent {
  id: string;
  event_type: string;
  payload: any;
  metadata: any;
  created_at: string;
  source_product: string;
}

export default function ScribeActivity() {
  const { user } = useAuth();
  const [events, setEvents] = useState<ScribeEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileStats, setProfileStats] = useState<Record<string, number>>({});

  useEffect(() => {
    if (user) loadActivity();
  }, [user]);

  const loadActivity = async () => {
    setLoading(true);
    // Load scribe events from last 24h
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("shared_memory")
      .select("*")
      .eq("user_id", user!.id)
      .eq("source_product", "glassai-scribe")
      .gt("created_at", since)
      .order("created_at", { ascending: false })
      .limit(100);

    if (!error && data) {
      setEvents(data as ScribeEvent[]);
      // Compute per-domain stats
      const stats: Record<string, number> = {};
      for (const e of data) {
        const domain = (e.payload as any)?.domain || (e.payload as any)?.url || "unknown";
        const hostname = (() => { try { return new URL(domain).hostname; } catch { return domain; } })();
        stats[hostname] = (stats[hostname] || 0) + 1;
      }
      setProfileStats(stats);
    }
    setLoading(false);
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const topDomains = Object.entries(profileStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="rounded-xl border border-border/50 bg-card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-border/50 px-6 py-4">
        <Eye className="h-4 w-4 text-primary" />
        <span className="font-semibold">Scribe Activity</span>
        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
          Last 24h
        </span>
        <span className="ml-auto text-sm text-muted-foreground">
          {events.length} observations
        </span>
      </div>

      <div className="px-6 py-5">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No scribe observations in the last 24 hours. Enable passive scribe mode in the extension to start capturing.
          </p>
        ) : (
          <div className="space-y-4">
            {/* Domain summary */}
            {topDomains.length > 0 && (
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  <Globe className="h-3 w-3" /> Top Sites
                </p>
                <div className="flex flex-wrap gap-2">
                  {topDomains.map(([domain, count]) => (
                    <span key={domain} className="text-xs bg-secondary/50 border border-border/50 px-3 py-1.5 rounded-lg text-foreground">
                      {domain} <span className="text-muted-foreground ml-1">({count})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recent events timeline */}
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                <Activity className="h-3 w-3" /> Recent Activity
              </p>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {events.slice(0, 20).map(e => (
                  <div key={e.id} className="flex items-center gap-3 p-2 rounded-lg bg-secondary/20 text-sm">
                    <Clock className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="text-[11px] text-muted-foreground w-12 shrink-0">{formatTime(e.created_at)}</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded shrink-0">{e.event_type}</span>
                    <span className="text-xs text-foreground truncate flex-1">
                      {(e.payload as any)?.summary || (e.payload as any)?.type || (e.payload as any)?.url || "Observation"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
