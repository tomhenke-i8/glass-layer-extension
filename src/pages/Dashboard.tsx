import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSessions, fetchReports, generateDailyReport } from "@/lib/api";
import { Activity, FileText, Zap, TrendingUp, Sparkles, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import StatsCard from "@/components/StatsCard";
import RecentSessions from "@/components/RecentSessions";
import QuickActions from "@/components/QuickActions";
import FloatingChatPanel from "@/components/FloatingChatPanel";

export default function Dashboard() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialQuery, setChatInitialQuery] = useState("");

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();
      return data;
    },
    enabled: !!user,
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => fetchSessions(20),
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["reports"],
    queryFn: () => fetchReports(5),
  });

  const queryClient = useQueryClient();
  const reportMutation = useMutation({
    mutationFn: () => generateDailyReport(),
    onSuccess: () => {
      toast.success("Daily report generated!");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const completedSessions = sessions.filter((s) => s.result === "completed").length;
  const completionRate = sessions.length > 0 ? Math.round((completedSessions / sessions.length) * 100) : 0;

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Hero section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Good {getGreeting()}, <span className="text-gradient-primary">{profile?.display_name || "Companion"}</span>
          </h2>
          <p className="mt-1 text-muted-foreground">
            Your AI productivity dashboard — track, analyze, optimize.
          </p>
        </div>
        <Button
          onClick={() => reportMutation.mutate()}
          disabled={reportMutation.isPending}
          className="gap-2"
        >
          <Sparkles className="h-4 w-4" />
          {reportMutation.isPending ? "Generating..." : "Generate Daily Report"}
        </Button>
      </div>

      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (searchQuery.trim()) {
            setChatInitialQuery(searchQuery.trim());
            setChatOpen(true);
            setSearchQuery("");
          }
        }}
        className="relative"
      >
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="What do you need help with? e.g. 'Change my GitHub password'"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-14 rounded-xl border-border bg-card pl-12 text-base placeholder:text-muted-foreground/60 focus-visible:ring-primary"
        />
      </form>

      <FloatingChatPanel
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery={chatInitialQuery}
      />

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Sessions Today"
          value={sessions.length}
          icon={Activity}
          accent="primary"
        />
        <StatsCard
          title="Completion Rate"
          value={`${completionRate}%`}
          icon={TrendingUp}
          accent="success"
        />
        <StatsCard
          title="Reports Generated"
          value={reports.length}
          icon={FileText}
          accent="accent"
        />
        <StatsCard
          title="Automations Found"
          value={reports.reduce((acc, r) => acc + ((r.suggested_automations as string[]) || []).length, 0)}
          icon={Zap}
          accent="warning"
        />
      </div>

      {/* Content grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentSessions sessions={sessions.slice(0, 8)} />
        </div>
        <div>
          <QuickActions latestReport={reports[0]} />
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
