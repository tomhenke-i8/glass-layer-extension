import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FileText, Play, Loader2, CheckCircle2, XCircle,
  Clock, ExternalLink, Zap, Users
} from "lucide-react";

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
  processing: <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />,
  completed: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
  failed: <XCircle className="h-3.5 w-3.5 text-destructive" />,
};

export default function BatchReportGenerator() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [range, setRange] = useState("1-10");
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);

  // Fetch existing reports
  const { data: reports = [], isLoading: loadingReports } = useQuery({
    queryKey: ["creator-reports", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("creator_reports")
        .select("*")
        .order("influencer_number");
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    refetchInterval: activeBatchId ? 5000 : false,
  });

  const startBatch = useMutation({
    mutationFn: async () => {
      const [start, end] = range.split("-").map(Number);
      const { data, error } = await supabase.functions.invoke("batch-creator-reports", {
        body: { action: "start", range: { start, end } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setActiveBatchId(data.batch_id);
      toast.success(`Batch started: processing ${data.total} influencers`);
      queryClient.invalidateQueries({ queryKey: ["creator-reports"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to start batch");
    },
  });

  const totalReports = reports.length;
  const completedReports = reports.filter((r: any) => r.status === "completed").length;
  const failedReports = reports.filter((r: any) => r.status === "failed").length;
  const processingReports = reports.filter((r: any) => r.status === "processing").length;
  const progress = totalReports > 0 ? Math.round((completedReports / totalReports) * 100) : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <FileText className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Influencer Audit Reports</CardTitle>
              <CardDescription className="text-xs">
                Pre-generate Creator Intelligence Reports for outreach
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Users className="h-3 w-3" />
            {completedReports}/{totalReports || "100"} generated
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Progress bar */}
        {totalReports > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{completedReports} completed • {failedReports} failed • {processingReports} processing</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3">
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1-10">Tier 1: #1–10 (Flagship)</SelectItem>
              <SelectItem value="11-20">Tier 2: #11–20 (AI Niche)</SelectItem>
              <SelectItem value="21-50">Tier 3: #21–50 (Tech/Dev)</SelectItem>
              <SelectItem value="1-50">All Tech: #1–50</SelectItem>
            </SelectContent>
          </Select>

          <Button
            onClick={() => startBatch.mutate()}
            disabled={startBatch.isPending || processingReports > 0}
            className="gap-2"
          >
            {startBatch.isPending || processingReports > 0 ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            {processingReports > 0 ? "Generating..." : "Generate Reports"}
          </Button>
        </div>

        {/* Report list */}
        {reports.length > 0 && (
          <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
            {reports.map((report: any) => (
              <div
                key={report.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {STATUS_ICONS[report.status] || STATUS_ICONS.pending}
                  <span className="text-xs font-medium text-muted-foreground w-6">
                    #{report.influencer_number}
                  </span>
                  <span className="text-sm font-medium truncate">
                    {report.influencer_name}
                  </span>
                  {report.tier && (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {report.tier}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {report.status === "failed" && report.error_message && (
                    <span className="text-[10px] text-destructive truncate max-w-[150px]" title={report.error_message}>
                      {report.error_message}
                    </span>
                  )}
                  {report.status === "completed" && report.shared_page_slug && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={() => window.open(`/s/${report.shared_page_slug}`, "_blank")}
                    >
                      <ExternalLink className="h-3 w-3" />
                      View
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
