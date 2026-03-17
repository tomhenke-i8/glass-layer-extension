import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  FileText, Play, Loader2, CheckCircle2, XCircle,
  Clock, ExternalLink, Zap, Users, Upload, FileUp, Download
} from "lucide-react";

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
  processing: <Loader2 className="h-3.5 w-3.5 text-primary animate-spin" />,
  completed: <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />,
  failed: <XCircle className="h-3.5 w-3.5 text-destructive" />,
};

interface ParsedCreator {
  name: string;
  url: string;
  platform?: string;
  subs?: string;
  category?: string;
}

function parseCsv(text: string): ParsedCreator[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];

  const headerLine = lines[0].toLowerCase();
  const headers = headerLine.split(",").map(h => h.trim().replace(/"/g, ""));

  const nameIdx = headers.findIndex(h => ["name", "creator", "influencer", "channel"].includes(h));
  const urlIdx = headers.findIndex(h => ["url", "channel_url", "link", "youtube", "channel url"].includes(h));
  const platformIdx = headers.findIndex(h => ["platform"].includes(h));
  const subsIdx = headers.findIndex(h => ["subs", "subscribers", "follower", "followers"].includes(h));
  const catIdx = headers.findIndex(h => ["category", "niche", "topic"].includes(h));

  if (nameIdx === -1 || urlIdx === -1) return [];

  return lines.slice(1).map(line => {
    const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g, ""));
    return {
      name: cols[nameIdx] || "",
      url: cols[urlIdx] || "",
      platform: platformIdx >= 0 ? cols[platformIdx] : "YouTube",
      subs: subsIdx >= 0 ? cols[subsIdx] : undefined,
      category: catIdx >= 0 ? cols[catIdx] : undefined,
    };
  }).filter(c => c.name && c.url);
}

const SAMPLE_CSV = `name,url,platform,subscribers,category
"Jane Doe","https://youtube.com/@janedoe","YouTube","~500K","AI & Tech"
"John Smith","https://youtube.com/@johnsmith","YouTube","~200K","Marketing"`;

export default function BatchReportGenerator() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [range, setRange] = useState("1-10");
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [tab, setTab] = useState("preset");
  const [csvText, setCsvText] = useState("");
  const [parsedCreators, setParsedCreators] = useState<ParsedCreator[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoAdvanceRef = useRef(false);

  const { data: reports = [] } = useQuery({
    queryKey: ["creator-reports", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("creator_reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
    refetchInterval: activeBatchId ? 5000 : false,
  });

  const startBatch = useMutation({
    mutationFn: async () => {
      if (tab === "custom" && parsedCreators.length > 0) {
        const { data, error } = await supabase.functions.invoke("batch-creator-reports", {
          body: { action: "start", custom_targets: parsedCreators },
        });
        if (error) throw error;
        return data;
      }

      const [start, end] = range.split("-").map(Number);
      const { data, error } = await supabase.functions.invoke("batch-creator-reports", {
        body: { action: "start", range: { start, end } },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setActiveBatchId(data.batch_id);
      const count = data.total || 0;
      if (count === 0) {
        toast.info(data.message || "All creators already have reports");
      } else {
        toast.success(`Batch started: processing ${count} creators`);
      }
      queryClient.invalidateQueries({ queryKey: ["creator-reports"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to start batch");
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      setCsvText(text);
      const parsed = parseCsv(text);
      setParsedCreators(parsed);
      if (parsed.length === 0) {
        toast.error("Could not parse CSV. Make sure it has 'name' and 'url' columns.");
      } else {
        toast.success(`Parsed ${parsed.length} creators from CSV`);
      }
    };
    reader.readAsText(file);
  };

  const handlePasteChange = (text: string) => {
    setCsvText(text);
    if (text.trim().length > 20) {
      const parsed = parseCsv(text);
      setParsedCreators(parsed);
    } else {
      setParsedCreators([]);
    }
  };

  useEffect(() => {
    if (activeBatchId || reports.length === 0) return;
    const inFlight = reports.filter((r: any) => ["pending", "processing"].includes(r.status) && r.batch_id);
    if (inFlight.length === 0) return;
    setActiveBatchId(inFlight[0].batch_id);
  }, [reports, activeBatchId]);

  // Monitor batch progress — server-side cron handles continuation now,
  // so we just poll for status updates and detect completion
  useEffect(() => {
    if (!activeBatchId) return;

    const tick = async () => {
      try {
        const { data: statusData, error: statusError } = await supabase.functions.invoke("batch-creator-reports", {
          body: { action: "status", batch_id: activeBatchId },
        });
        if (statusError) throw statusError;

        const pending = Number(statusData?.pending ?? 0);
        const processing = Number(statusData?.processing ?? 0);
        const total = Number(statusData?.total ?? 0);
        const completed = Number(statusData?.completed ?? 0);
        const failed = Number(statusData?.failed ?? 0);

        queryClient.invalidateQueries({ queryKey: ["creator-reports"] });

        if (total > 0 && pending === 0 && processing === 0 && completed + failed >= total) {
          setActiveBatchId(null);
          toast.success(`Batch finished: ${completed} completed, ${failed} failed`);
        }
      } catch (error) {
        console.error("batch status poll failed", error);
      }
    };

    tick();
    const interval = window.setInterval(tick, 15000);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeBatchId, queryClient]);

  const visibleReports = activeBatchId
    ? reports.filter((r: any) => r.batch_id === activeBatchId)
    : reports;

  const totalReports = visibleReports.length;
  const completedReports = visibleReports.filter((r: any) => r.status === "completed").length;
  const failedReports = visibleReports.filter((r: any) => r.status === "failed").length;
  const processingReports = visibleReports.filter((r: any) => r.status === "processing").length;
  const pendingReports = visibleReports.filter((r: any) => r.status === "pending").length;
  const doneReports = completedReports + failedReports;
  const progress = totalReports > 0 ? Math.round((doneReports / totalReports) * 100) : 0;

  const canStart = tab === "preset" || (tab === "custom" && parsedCreators.length > 0);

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
                Generate Creator Intelligence Reports — from presets or your own list
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="gap-1">
            <Users className="h-3 w-3" />
            {doneReports}/{totalReports || "—"} finished
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {totalReports > 0 && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                {completedReports} completed • {failedReports} failed • {processingReports} processing • {pendingReports} pending
              </span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preset" className="gap-1.5 text-xs">
              <Users className="h-3.5 w-3.5" />
              Preset List
            </TabsTrigger>
            <TabsTrigger value="custom" className="gap-1.5 text-xs">
              <Upload className="h-3.5 w-3.5" />
              Upload CSV
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preset" className="mt-3 space-y-3">
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1-10">🏆 Tier 1: #1–10 — Flagship Tech (Matt Wolfe, Fireship…)</SelectItem>
                <SelectItem value="11-20">🎯 Tier 2: #11–20 — AI Niche (AI Jason, Skill Leap AI…)</SelectItem>
                <SelectItem value="21-50">⚡ Tier 3: #21–50 — Tech/Dev (Theo, NetworkChuck…)</SelectItem>
                <SelectItem value="1-50">📦 All Tech: #1–50 (50 targets)</SelectItem>
                <SelectItem value="51-60">💰 Biz Tier 1: #51–60 — Top Business (Hormozi, Ali Abdaal…)</SelectItem>
                <SelectItem value="61-80">📈 Biz Tier 2: #61–80 — Business/MMO (Brett Malinowski…)</SelectItem>
                <SelectItem value="51-80">📦 All Business: #51–80 (30 targets)</SelectItem>
                <SelectItem value="81-100">🎨 Content Creators: #81–100 (Peter McKinnon, MKBHD…)</SelectItem>
                <SelectItem value="1-100">🚀 ALL 100 TARGETS — Full Campaign</SelectItem>
              </SelectContent>
            </Select>
            <div className="rounded-lg border border-border/50 bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground leading-relaxed">
                <strong className="text-foreground">Campaign playbook:</strong> Generate reports first → deploy an outreach template below → assign contacts → launch. 
                Each report becomes a personalized lead magnet with a shareable link.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="custom" className="mt-3 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Upload a CSV or paste it below. Required columns: <code className="rounded bg-muted px-1">name</code>, <code className="rounded bg-muted px-1">url</code>
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={() => {
                    const blob = new Blob([SAMPLE_CSV], { type: "text/csv" });
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = "creator-list-template.csv";
                    a.click();
                  }}
                >
                  <Download className="h-3 w-3" />
                  Template
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFileUpload}
              />

              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2 border-dashed"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp className="h-4 w-4" />
                Choose CSV File
              </Button>

              <Textarea
                placeholder={SAMPLE_CSV}
                value={csvText}
                onChange={(e) => handlePasteChange(e.target.value)}
                className="min-h-[100px] font-mono text-xs"
              />

              {parsedCreators.length > 0 && (
                <div className="space-y-1 rounded-lg bg-muted/30 px-3 py-2">
                  <p className="text-xs font-medium text-foreground">✅ {parsedCreators.length} creators parsed</p>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedCreators.slice(0, 8).map((c, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">
                        {c.name}
                      </Badge>
                    ))}
                    {parsedCreators.length > 8 && (
                      <Badge variant="outline" className="text-[10px]">
                        +{parsedCreators.length - 8} more
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <Button
          onClick={() => startBatch.mutate()}
          disabled={startBatch.isPending || !!activeBatchId || !canStart}
          className="w-full gap-2"
        >
          {startBatch.isPending || !!activeBatchId ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          {activeBatchId
            ? "Generating (runs in background)..."
            : tab === "custom" && parsedCreators.length > 0
              ? `Generate ${parsedCreators.length} Reports`
              : "Generate Reports"}
        </Button>

        {activeBatchId && (
          <p className="text-xs text-muted-foreground text-center">
            ✨ Reports generate automatically in the background — you can close this tab and come back later.
          </p>
        )}

        {visibleReports.length > 0 && (
          <div className="max-h-[400px] space-y-1.5 overflow-y-auto">
            {visibleReports
              .slice()
              .sort((a: any, b: any) => (a.influencer_number ?? 0) - (b.influencer_number ?? 0))
              .map((report: any) => (
                <div
                  key={report.id}
                  className="flex items-center justify-between rounded-lg bg-muted/30 px-3 py-2 transition-colors hover:bg-muted/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {STATUS_ICONS[report.status] || STATUS_ICONS.pending}
                    <span className="w-6 text-xs font-medium text-muted-foreground">#{report.influencer_number}</span>
                    <span className="truncate text-sm font-medium">{report.influencer_name}</span>
                    {report.tier && (
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        {report.tier}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {report.status === "failed" && report.error_message && (
                      <span className="max-w-[150px] truncate text-[10px] text-destructive" title={report.error_message}>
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
