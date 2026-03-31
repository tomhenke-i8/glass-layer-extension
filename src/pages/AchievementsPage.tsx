import { Trophy, Star, Flame, Zap, Target, Clock, Shield, Users } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface BadgeDef {
  icon: React.ElementType;
  name: string;
  desc: string;
  threshold: number;
  getValue: (stats: Stats) => number;
}

interface Stats {
  totalSessions: number;
  completedSessions: number;
  fastSessions: number;
  uniqueDomains: number;
  streakDays: number;
  privacyScore: number;
  sharedCount: number;
  perfectDays: number;
}

const badgeDefs: BadgeDef[] = [
  { icon: Trophy, name: "Task Master", desc: "Complete 10 sessions", threshold: 10, getValue: (s) => s.completedSessions },
  { icon: Zap, name: "Speed Runner", desc: "Finish 3 sessions under 1 min", threshold: 3, getValue: (s) => s.fastSessions },
  { icon: Flame, name: "5-Day Streak", desc: "Use Glass AI 5 days in a row", threshold: 5, getValue: (s) => s.streakDays },
  { icon: Target, name: "Precision", desc: "3 days with 100% success rate", threshold: 3, getValue: (s) => s.perfectDays },
  { icon: Star, name: "Explorer", desc: "Guide on 10 different sites", threshold: 10, getValue: (s) => s.uniqueDomains },
  { icon: Clock, name: "Marathon", desc: "50 total sessions", threshold: 50, getValue: (s) => s.totalSessions },
  { icon: Shield, name: "Privacy Pro", desc: "Enable all privacy settings", threshold: 3, getValue: (s) => s.privacyScore },
  { icon: Users, name: "Team Player", desc: "Share 5 guides", threshold: 5, getValue: (s) => s.sharedCount },
];

function computeStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const unique = [...new Set(dates.map((d) => d.slice(0, 10)))].sort().reverse();
  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const prev = new Date(unique[i - 1]);
    const curr = new Date(unique[i]);
    const diff = (prev.getTime() - curr.getTime()) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  // Check if streak includes today
  const today = new Date().toISOString().slice(0, 10);
  if (unique[0] !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (unique[0] !== yesterday) return 0;
  }
  return streak;
}

function computePerfectDays(sessions: { created_at: string; result: string | null }[]): number {
  const byDay: Record<string, { total: number; completed: number }> = {};
  sessions.forEach((s) => {
    const day = s.created_at.slice(0, 10);
    if (!byDay[day]) byDay[day] = { total: 0, completed: 0 };
    byDay[day].total++;
    if (s.result === "completed") byDay[day].completed++;
  });
  return Object.values(byDay).filter((d) => d.total > 0 && d.completed === d.total).length;
}

export default function AchievementsPage() {
  const { user } = useAuth();
  usePageTitle("Achievements");

  const { data: stats } = useQuery<Stats>({
    queryKey: ["achievement-stats", user?.id],
    queryFn: async () => {
      if (!user) throw new Error("Not authenticated");

      const [sessionsRes, prefsRes, sharedPagesRes] = await Promise.all([
        supabase
          .from("coaching_sessions")
          .select("id, created_at, result, duration_seconds, url")
          .eq("user_id", user.id),
        supabase
          .from("user_preferences")
          .select("pii_masking, hipaa_mode, privacy_mode")
          .eq("user_id", user.id)
          .single(),
        supabase
          .from("shared_pages")
          .select("id")
          .eq("owner_id", user.id),
      ]);

      const sessions = sessionsRes.data || [];
      const prefs = prefsRes.data;
      const sharedPages = sharedPagesRes?.data || [];

      const completedSessions = sessions.filter((s) => s.result === "completed").length;
      const fastSessions = sessions.filter(
        (s) => s.result === "completed" && (s.duration_seconds || 999) < 60
      ).length;

      const domains = new Set<string>();
      sessions.forEach((s) => {
        try { domains.add(new URL(s.url).hostname); } catch { /* skip */ }
      });

      const streakDays = computeStreak(sessions.map((s) => s.created_at));
      const perfectDays = computePerfectDays(sessions);

      let privacyScore = 0;
      if (prefs?.pii_masking) privacyScore++;
      if (prefs?.hipaa_mode) privacyScore++;
      if (prefs?.privacy_mode === "encrypted" || prefs?.privacy_mode === "enterprise") privacyScore++;

      return {
        totalSessions: sessions.length,
        completedSessions,
        fastSessions,
        uniqueDomains: domains.size,
        streakDays,
        privacyScore,
        sharedCount: sharedPages?.length || 0,
        perfectDays,
      };
    },
    enabled: !!user,
    staleTime: 60000,
  });

  const s = stats || {
    totalSessions: 0, completedSessions: 0, fastSessions: 0,
    uniqueDomains: 0, streakDays: 0, privacyScore: 0, sharedCount: 0, perfectDays: 0,
  };

  const badges = badgeDefs.map((def) => {
    const current = def.getValue(s);
    const progress = Math.min(Math.round((current / def.threshold) * 100), 100);
    return { ...def, earned: current >= def.threshold, progress, current };
  });

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-primary">Achievements</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {earnedCount} of {badges.length} badges earned — keep going!
        </p>
      </div>

      {/* Streak banner */}
      {s.streakDays > 0 && (
        <div className="rounded-xl border border-primary/30 bg-card p-5 flex items-center gap-4">
          <div className="text-4xl">🔥</div>
          <div>
            <h3 className="text-sm font-bold text-foreground">{s.streakDays}-Day Streak!</h3>
            <p className="text-xs text-muted-foreground">You're on fire. Come back tomorrow to keep it going.</p>
          </div>
          <div className="ml-auto flex gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => (
              <div
                key={d}
                className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold ${
                  d <= s.streakDays
                    ? "bg-primary/20 text-primary"
                    : "bg-secondary/40 text-muted-foreground"
                }`}
              >
                {d <= s.streakDays ? "✓" : d}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badge grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {badges.map((badge) => (
          <div
            key={badge.name}
            className={`rounded-xl border bg-card p-5 text-center transition-all duration-300 ${
              badge.earned ? "border-primary/30" : "border-border opacity-70 hover:opacity-100"
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center mb-3 ${
                badge.earned ? "bg-primary/20" : "bg-secondary/40"
              }`}
            >
              <badge.icon
                className={`w-6 h-6 ${badge.earned ? "text-primary" : "text-muted-foreground"}`}
              />
            </div>
            <h3 className={`text-sm font-semibold ${badge.earned ? "text-foreground" : "text-muted-foreground"}`}>
              {badge.name}
            </h3>
            <p className="text-[10px] text-muted-foreground mt-1">{badge.desc}</p>
            {!badge.earned && (
              <div className="mt-3">
                <div className="h-1 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/50"
                    style={{ width: `${badge.progress}%` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {badge.current}/{badge.threshold} ({badge.progress}%)
                </p>
              </div>
            )}
            {badge.earned && (
              <p className="text-[10px] text-primary mt-2 font-medium">✓ Earned</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
