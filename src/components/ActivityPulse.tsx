import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  ChevronDown,
  ChevronUp,
  Globe,
  Activity,
  Clock,
  Layers,
  ArrowUpRight,
  Zap,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";

interface MemoryStats {
  totalMemories: number;
  totalDomains: number;
  todayMemories: number;
  weekMemories: number;
  topDomains: { domain: string; count: number }[];
  weeklyGrowth: number[];
}

interface SessionStats {
  todaySessions: number;
  weekSessions: number;
  todayDuration: number;
  timeSavedMinutes: number;
}

interface TimelineEntry {
  id: string;
  type: "session" | "memory";
  title: string;
  subtitle: string;
  time: string;
  domain?: string;
}

function useActivityStats() {
  const { user } = useAuth();

  const { data: memoryStats } = useQuery<MemoryStats>({
    queryKey: ["activity-pulse-memory", user?.id],
    queryFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 86400000).toISOString();

      // Get all memories for counts
      const { data: allMemories, error } = await supabase
        .from("behavioral_memory")
        .select("id, domain, captured_at")
        .eq("user_id", user.id)
        .order("captured_at", { ascending: false });

      if (error) throw error;
      const memories = allMemories || [];

      const totalMemories = memories.length;
      const domains = new Set(memories.map((m) => m.domain).filter(Boolean));
      const todayMemories = memories.filter((m) => m.captured_at >= todayStart).length;
      const weekMemories = memories.filter((m) => m.captured_at >= weekStart).length;

      // Top domains
      const domainCounts: Record<string, number> = {};
      memories.forEach((m) => {
        if (m.domain) domainCounts[m.domain] = (domainCounts[m.domain] || 0) + 1;
      });
      const topDomains = Object.entries(domainCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([domain, count]) => ({ domain, count }));

      // Weekly growth (last 4 weeks)
      const weeklyGrowth = [0, 1, 2, 3].map((weeksAgo) => {
        const start = new Date(now.getTime() - (weeksAgo + 1) * 7 * 86400000).toISOString();
        const end = new Date(now.getTime() - weeksAgo * 7 * 86400000).toISOString();
        return memories.filter((m) => m.captured_at >= start && m.captured_at < end).length;
      }).reverse();

      return { totalMemories, totalDomains: domains.size, todayMemories, weekMemories, topDomains, weeklyGrowth };
    },
    enabled: !!user,
    staleTime: 60000,
  });

  const { data: sessionStats } = useQuery<SessionStats>({
    queryKey: ["activity-pulse-sessions", user?.id],
    queryFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 86400000).toISOString();

      const { data: sessions, error } = await supabase
        .from("coaching_sessions")
        .select("id, created_at, duration_seconds, completed_steps, total_steps, result")
        .eq("user_id", user.id)
        .gte("created_at", weekStart);

      if (error) throw error;
      const all = sessions || [];
      const today = all.filter((s) => s.created_at >= todayStart);

      // Estimate time saved: completed sessions × avg 3 min saved per session
      const completedToday = today.filter((s) => s.result === "completed").length;
      const timeSavedMinutes = completedToday * 3 + Math.floor(today.reduce((acc, s) => acc + (s.completed_steps || 0), 0) * 0.5);

      return {
        todaySessions: today.length,
        weekSessions: all.length,
        todayDuration: today.reduce((acc, s) => acc + (s.duration_seconds || 0), 0),
        timeSavedMinutes,
      };
    },
    enabled: !!user,
    staleTime: 60000,
  });

  const { data: timeline } = useQuery<TimelineEntry[]>({
    queryKey: ["activity-pulse-timeline", user?.id],
    queryFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const weekStart = new Date(Date.now() - 7 * 86400000).toISOString();

      const [sessionsRes, memoriesRes] = await Promise.all([
        supabase
          .from("coaching_sessions")
          .select("id, created_at, title, goal, url")
          .eq("user_id", user.id)
          .gte("created_at", weekStart)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("behavioral_memory")
          .select("id, captured_at, type, label, domain, source_title")
          .eq("user_id", user.id)
          .gte("captured_at", weekStart)
          .order("captured_at", { ascending: false })
          .limit(30),
      ]);

      const entries: TimelineEntry[] = [];

      (sessionsRes.data || []).forEach((s) => {
        let hostname = "unknown";
        try { hostname = new URL(s.url).hostname; } catch { /* invalid URL */ }
        entries.push({
          id: s.id,
          type: "session",
          title: s.title || s.goal,
          subtitle: hostname,
          time: s.created_at,
          domain: hostname,
        });
      });

      (memoriesRes.data || []).forEach((m) => {
        entries.push({
          id: m.id,
          type: "memory",
          title: m.label || m.source_title || m.type,
          subtitle: m.domain || "unknown",
          time: m.captured_at,
          domain: m.domain || undefined,
        });
      });

      return entries.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    },
    enabled: !!user,
    staleTime: 60000,
  });

  return { memoryStats, sessionStats, timeline };
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.round(seconds / 60);
  return `~${mins} min`;
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function MiniTrendBar({ data }: { data: number[] }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-6">
      {data.map((val, i) => (
        <div
          key={i}
          className="w-2 rounded-sm bg-primary/60 transition-all"
          style={{ height: `${Math.max((val / max) * 100, 8)}%` }}
        />
      ))}
    </div>
  );
}

function ClickableStat({
  label,
  value,
  icon: Icon,
  onClick,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors group"
      title={`View ${label}`}
    >
      <Icon className="h-3 w-3" />
      <span className="font-medium text-foreground">{value}</span>
      <span className="hidden sm:inline">{label}</span>
      {onClick && <ArrowUpRight className="h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />}
    </button>
  );
}

export default function ActivityPulse() {
  const [expanded, setExpanded] = useState(false);
  const { memoryStats, sessionStats, timeline } = useActivityStats();
  const navigate = useNavigate();

  const todayTimeline = useMemo(() => {
    if (!timeline) return [];
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return timeline.filter((e) => new Date(e.time) >= todayStart);
  }, [timeline]);

  const mem = memoryStats || { totalMemories: 0, totalDomains: 0, todayMemories: 0, weekMemories: 0, topDomains: [], weeklyGrowth: [0, 0, 0, 0] };
  const sess = sessionStats || { todaySessions: 0, weekSessions: 0, todayDuration: 0, timeSavedMinutes: 0 };
  const timeSaved = sess.timeSavedMinutes;

  return (
    <motion.div
      layout
      className="rounded-xl border border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden"
    >
      {/* Collapsed strip */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-secondary/30 transition-colors"
      >
        <div className="flex items-center gap-3 overflow-x-auto">
          <div className="flex items-center gap-1.5">
            <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
            <span className="text-xs font-semibold text-foreground">Today</span>
          </div>

          <div className="h-4 w-px bg-border" />

          <ClickableStat
            label="sessions"
            value={sess.todaySessions}
            icon={Activity}
            onClick={() => { navigate("/sessions"); }}
          />
          <ClickableStat
            label="memories"
            value={mem.todayMemories}
            icon={Layers}
          />
          {sess.todayDuration > 0 && (
            <ClickableStat
              label="guided"
              value={formatDuration(sess.todayDuration)}
              icon={Clock}
            />
          )}
          {timeSaved > 0 && (
            <ClickableStat
              label="saved"
              value={`~${timeSaved} min`}
              icon={Zap}
            />
          )}

          <div className="h-4 w-px bg-border" />

          <div className="flex items-center gap-1.5 text-xs">
            <Brain className="h-3 w-3 text-primary" />
            <span className="font-medium text-primary">{mem.totalMemories}</span>
            <span className="text-muted-foreground hidden sm:inline">across {mem.totalDomains} domains</span>
          </div>
        </div>

        {expanded ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 ml-2" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 ml-2" />
        )}
      </button>

      {/* Expanded panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="border-t border-border/50"
          >
            <Tabs defaultValue="today" className="w-full">
              <div className="px-4 pt-3">
                <TabsList className="h-8">
                  <TabsTrigger value="today" className="text-xs px-3 py-1">Today</TabsTrigger>
                  <TabsTrigger value="week" className="text-xs px-3 py-1">This Week</TabsTrigger>
                  <TabsTrigger value="knowledge" className="text-xs px-3 py-1">Glass IQ</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="today" className="px-4 pb-4 pt-2">
                <TimelineList entries={todayTimeline} emptyText="No activity yet today" />
              </TabsContent>

              <TabsContent value="week" className="px-4 pb-4 pt-2">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted-foreground">
                    {sess.weekSessions} sessions · {mem.weekMemories} memories this week
                  </span>
                </div>
                <TimelineList entries={timeline || []} emptyText="No activity this week" />
              </TabsContent>

              <TabsContent value="knowledge" className="px-4 pb-4 pt-2">
                <KnowledgeGrowth stats={mem} />
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function TimelineList({ entries, emptyText }: { entries: TimelineEntry[]; emptyText: string }) {
  if (entries.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-4 text-center">{emptyText}</p>
    );
  }

  return (
    <div className="space-y-1 max-h-64 overflow-y-auto">
      {entries.slice(0, 20).map((entry) => (
        <div
          key={entry.id}
          className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-secondary/40 transition-colors text-xs"
        >
          <div
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
              entry.type === "session" ? "bg-primary" : "bg-accent"
            }`}
          />
          <span className="font-medium text-foreground truncate flex-1">{entry.title}</span>
          <span className="text-muted-foreground truncate max-w-[120px]">{entry.subtitle}</span>
          <span className="text-muted-foreground/60 shrink-0">{formatTimeAgo(entry.time)}</span>
        </div>
      ))}
    </div>
  );
}

function KnowledgeGrowth({ stats }: { stats: MemoryStats }) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      {/* Overall Glass IQ */}
      <div className="flex items-center gap-4">
        <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-primary/10">
          <Brain className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">{stats.totalMemories}</span>
            <span className="text-sm text-muted-foreground">memories</span>
          </div>
          <span className="text-xs text-muted-foreground">across {stats.totalDomains} domains</span>
        </div>
        <MiniTrendBar data={stats.weeklyGrowth} />
      </div>

      {/* Weekly trend labels */}
      <div className="flex items-center gap-1 text-[10px] text-muted-foreground/60 justify-end">
        <span>4w ago</span>
        <span className="mx-2">→</span>
        <span>this week</span>
      </div>

      {/* Top domains — clickable */}
      {stats.topDomains.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-medium text-muted-foreground">Top Domains</span>
          {stats.topDomains.map((d) => (
            <button
              key={d.domain}
              onClick={() => navigate(`/sessions?domain=${encodeURIComponent(d.domain)}`)}
              className="w-full flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-secondary/40 transition-colors group"
              title={`View memories from ${d.domain}`}
            >
              <Globe className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-foreground flex-1 truncate text-left group-hover:text-primary transition-colors">{d.domain}</span>
              <span className="text-xs text-muted-foreground">{d.count}</span>
              <Progress
                value={(d.count / stats.totalMemories) * 100}
                className="w-16 h-1.5"
              />
              <ArrowUpRight className="h-3 w-3 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
