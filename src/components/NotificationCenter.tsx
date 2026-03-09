import { useState } from "react";
import { Bell, Trophy, Flame, FileText, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";

interface Notification {
  id: string;
  type: "report" | "streak" | "achievement";
  title: string;
  description: string;
  time: string;
  read: boolean;
  link: string;
}

export default function NotificationCenter() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const items: Notification[] = [];

      // Check for recent reports
      const { data: reports } = await supabase
        .from("daily_reports")
        .select("id, report_date, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(3);

      (reports || []).forEach((r) => {
        const age = Date.now() - new Date(r.created_at).getTime();
        if (age < 24 * 60 * 60 * 1000) {
           items.push({
            id: `report-${r.id}`,
            type: "report",
            title: "Daily Report Ready",
            description: `Your report for ${r.report_date} is available.`,
            time: r.created_at,
            read: false,
            link: "/reports",
          });
        }
      });

      // Check streak
      const { data: sessions } = await supabase
        .from("coaching_sessions")
        .select("created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      if (sessions && sessions.length > 0) {
        const uniqueDays = [...new Set(sessions.map((s) => s.created_at.slice(0, 10)))].sort().reverse();
        let streak = 1;
        for (let i = 1; i < uniqueDays.length; i++) {
          const prev = new Date(uniqueDays[i - 1]);
          const curr = new Date(uniqueDays[i]);
          if ((prev.getTime() - curr.getTime()) / 86400000 === 1) streak++;
          else break;
        }
        if (streak >= 3) {
          items.push({
            id: `streak-${streak}`,
            type: "streak",
            title: `${streak}-Day Streak! 🔥`,
            description: "Keep it going — come back tomorrow!",
            time: new Date().toISOString(),
            read: false,
            link: "/achievements",
          });
        }

        // Session milestone
        const milestones = [10, 25, 50, 100];
        const count = sessions.length;
        const hit = milestones.find((m) => count >= m && count < m + 3);
        if (hit) {
          items.push({
            id: `milestone-${hit}`,
            type: "achievement",
            title: `${hit} Sessions Reached! 🏆`,
            description: `You've completed ${count} coaching sessions.`,
            time: new Date().toISOString(),
            read: false,
            link: "/achievements",
          });
        }
      }

      return items;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const visible = notifications.filter((n) => !dismissed.has(n.id));
  const unreadCount = visible.length;

  const iconMap = {
    report: FileText,
    streak: Flame,
    achievement: Trophy,
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
        </div>
        {visible.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            All caught up! 🎉
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y divide-border/30">
            {visible.map((n) => {
              const Icon = iconMap[n.type];
              return (
                <div
                  key={n.id}
                  className="px-4 py-3 flex items-start gap-3 hover:bg-secondary/30 transition-colors cursor-pointer"
                  onClick={() => {
                    setOpen(false);
                    navigate(n.link);
                  }}
                >
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground">{n.description}</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-1">
                      {formatDistanceToNow(new Date(n.time), { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDismissed((prev) => new Set(prev).add(n.id));
                    }}
                    className="p-1 rounded hover:bg-secondary text-muted-foreground/40 hover:text-muted-foreground"
                    aria-label="Dismiss"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
