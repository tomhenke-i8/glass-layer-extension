import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usePageTitle } from "@/hooks/usePageTitle";
import { fetchReports, generateDailyReport } from "@/lib/api";
import { Sparkles, Calendar, Zap, Wrench, DollarSign, Lightbulb, Settings2, ArrowRight, Bot } from "lucide-react";
import ScribeActivity from "@/components/reports/ScribeActivity";
import { ReportsSkeleton } from "@/components/PageSkeletons";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface TipSectionProps {
  items: string[];
  label: string;
  icon: React.ReactNode;
  colorClass: string;
}

function TipSection({ items, label, icon, colorClass }: TipSectionProps) {
  if (!items?.length) return null;
  return (
    <div className="mt-4 space-y-2">
      <p className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${colorClass}`}>
        {icon} {label}
      </p>
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="text-sm text-muted-foreground">• {item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function ReportsPage() {
  usePageTitle("Reports");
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
          <p className="text-muted-foreground">AI-generated companion insights</p>
        </div>
        <div className="flex gap-2">
          <Link to="/reports/config">
            <Button variant="outline" className="gap-2">
              <Settings2 className="h-4 w-4" /> Configure
            </Button>
          </Link>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="gap-2">
            <Sparkles className="h-4 w-4" />
            {mutation.isPending ? "Generating..." : "New Report"}
          </Button>
        </div>
      </div>

      {/* Scribe Activity */}
      <ScribeActivity />

      {isLoading ? (
        <ReportsSkeleton />
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-4">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">No reports yet</h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
              Reports are AI-generated summaries of your activity. Run a few agent tasks first, then generate your first daily briefing.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="gap-2">
              <Sparkles className="h-4 w-4" />
              {mutation.isPending ? "Generating..." : "Generate First Report"}
            </Button>
            <Link to="/agent">
              <Button variant="outline" className="gap-2 w-full">
                <Bot className="h-4 w-4" />
                Run an Agent First
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const raw = report.raw_report as any;
            return (
              <div key={report.id} className="rounded-xl border border-border/50 bg-card overflow-hidden">
                <div className="flex items-center gap-3 border-b border-border/50 px-6 py-4">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="font-semibold">{report.report_date}</span>
                  <span className="ml-auto text-sm text-muted-foreground">
                    {report.session_count} activity signals
                  </span>
                </div>
                <div className="px-6 py-5">
                  <div className="prose prose-invert prose-sm max-w-none">
                    <p className="whitespace-pre-wrap text-sm text-secondary-foreground">{report.summary}</p>
                  </div>

                  <TipSection
                    items={report.suggested_automations as string[]}
                    label="Automations"
                    icon={<Zap className="h-3 w-3" />}
                    colorClass="text-accent"
                  />
                  <TipSection
                    items={report.suggested_tools as string[]}
                    label="Tools & Services"
                    icon={<Wrench className="h-3 w-3" />}
                    colorClass="text-primary"
                  />
                  <TipSection
                    items={raw?.moneySavingTips}
                    label="Money-Saving Tips"
                    icon={<DollarSign className="h-3 w-3" />}
                    colorClass="text-success"
                  />
                  <TipSection
                    items={raw?.problemSolvingTips}
                    label="Better Problem-Solving"
                    icon={<Lightbulb className="h-3 w-3" />}
                    colorClass="text-warning"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
