import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSessions, fetchReports, generateDailyReport } from "@/lib/api";
import { Activity, FileText, Zap, TrendingUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import StatsCard from "@/components/StatsCard";
import RecentSessions from "@/components/RecentSessions";
import QuickActions from "@/components/QuickActions";

export default function Dashboard() {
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
            Good {getGreeting()}, <span className="text-gradient-primary">Coach</span>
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
