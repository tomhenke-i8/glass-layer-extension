import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchReports, generateDailyReport } from "@/lib/api";
import { Sparkles, Calendar, Zap, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ReportsPage() {
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ["reports"],
    queryFn: () => fetchReports(30),
  });

  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => generateDailyReport(),
    onSuccess: () => {
      toast.success("Report generated!");
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Daily Reports</h2>
          <p className="text-muted-foreground">AI-generated productivity insights</p>
        </div>
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="gap-2">
          <Sparkles className="h-4 w-4" />
          {mutation.isPending ? "Generating..." : "New Report"}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-border/50 bg-card p-12 text-center">
          <Sparkles className="mx-auto mb-4 h-8 w-8 text-accent" />
          <p className="text-lg font-semibold">No reports yet</p>
          <p className="mt-1 text-muted-foreground">Complete some coaching sessions, then generate your first daily report.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <div key={report.id} className="rounded-xl border border-border/50 bg-card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-border/50 px-6 py-4">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="font-semibold">{report.report_date}</span>
                <span className="ml-auto text-sm text-muted-foreground">
                  {report.session_count} sessions
                </span>
              </div>
              <div className="px-6 py-5">
                <div className="prose prose-invert prose-sm max-w-none">
                  <p className="whitespace-pre-wrap text-sm text-secondary-foreground">{report.summary}</p>
                </div>

                {(report.suggested_automations as string[])?.length > 0 && (
                  <div className="mt-5 space-y-2">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                      <Zap className="h-3 w-3" /> Automations
                    </p>
                    <ul className="space-y-1">
                      {(report.suggested_automations as string[]).map((a, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {a}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {(report.suggested_tools as string[])?.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                      <Wrench className="h-3 w-3" /> Tools
                    </p>
                    <ul className="space-y-1">
                      {(report.suggested_tools as string[]).map((t, i) => (
                        <li key={i} className="text-sm text-muted-foreground">• {t}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
