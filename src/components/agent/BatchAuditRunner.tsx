/**
 * BatchAuditRunner — Process multiple YouTube channel URLs through the creator-audit
 * edge function. Shows progress, results, and links to generated reports.
 */
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2, ExternalLink, Check, AlertCircle, Play, Pause,
  Upload, ListChecks, Youtube, BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface AuditJob {
  url: string;
  name: string;
  status: "pending" | "running" | "done" | "error";
  result?: { slug: string; title: string; share_url: string };
  error?: string;
}

const BatchAuditRunner = () => {
  const { user } = useAuth();
  const [rawInput, setRawInput] = useState("");
  const [jobs, setJobs] = useState<AuditJob[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const pauseRef = useRef(false);

  const parseInput = () => {
    const lines = rawInput
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const parsed: AuditJob[] = lines.map((line) => {
      // Support "URL, Name" or "URL | Name" or just "URL"
      const parts = line.split(/[,|]/).map((p) => p.trim());
      const url = parts[0];
      const name = parts[1] || "";
      return { url, name, status: "pending" as const };
    });

    setJobs(parsed);
    toast.success(`Parsed ${parsed.length} channels`);
  };

  const runBatch = async () => {
    if (!user) {
      toast.error("Please sign in");
      return;
    }
    setIsRunning(true);
    setIsPaused(false);
    pauseRef.current = false;

    for (let i = 0; i < jobs.length; i++) {
      if (pauseRef.current) {
        toast.info("Batch paused");
        break;
      }

      const job = jobs[i];
      if (job.status === "done") continue;

      // Update status to running
      setJobs((prev) =>
        prev.map((j, idx) => (idx === i ? { ...j, status: "running" } : j))
      );

      try {
        const { data, error } = await supabase.functions.invoke("creator-audit", {
          body: {
            channel_url: job.url,
            creator_name: job.name || undefined,
          },
        });

        if (error) throw error;

        setJobs((prev) =>
          prev.map((j, idx) =>
            idx === i
              ? {
                  ...j,
                  status: "done",
                  result: {
                    slug: data.slug,
                    title: data.title,
                    share_url: data.share_url,
                  },
                }
              : j
          )
        );
      } catch (err: any) {
        setJobs((prev) =>
          prev.map((j, idx) =>
            idx === i
              ? { ...j, status: "error", error: err.message || "Failed" }
              : j
          )
        );
      }

      // Small delay between requests to avoid rate limits
      if (i < jobs.length - 1 && !pauseRef.current) {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }

    setIsRunning(false);
    const doneCount = jobs.filter((j) => j.status === "done").length + 1;
    toast.success(`Batch complete: ${doneCount} reports generated`);
  };

  const handlePause = () => {
    pauseRef.current = true;
    setIsPaused(true);
    setIsRunning(false);
  };

  const completedCount = jobs.filter((j) => j.status === "done").length;
  const errorCount = jobs.filter((j) => j.status === "error").length;
  const progress = jobs.length > 0 ? ((completedCount + errorCount) / jobs.length) * 100 : 0;

  return (
    <Card className="border-border/50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <ListChecks className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base">Batch Audit Runner</CardTitle>
            <CardDescription className="text-xs">
              Paste YouTube channel URLs (one per line). Format: URL, Creator Name
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {jobs.length === 0 ? (
          <>
            <Textarea
              placeholder={`https://youtube.com/@MattWolfe, Matt Wolfe\nhttps://youtube.com/@mkbhd, MKBHD\nhttps://youtube.com/@fireship\n...`}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={8}
              className="font-mono text-xs"
            />
            <div className="flex items-center gap-3">
              <Button onClick={parseInput} disabled={!rawInput.trim()}>
                <Upload className="w-4 h-4 mr-1.5" />
                Parse URLs
              </Button>
              <span className="text-xs text-muted-foreground">
                {rawInput.split("\n").filter((l) => l.trim()).length} lines detected
              </span>
            </div>
          </>
        ) : (
          <>
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  {completedCount} of {jobs.length} complete
                  {errorCount > 0 && (
                    <span className="text-destructive ml-2">({errorCount} errors)</span>
                  )}
                </span>
                <span className="font-medium">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2">
              {!isRunning ? (
                <Button onClick={runBatch} size="sm">
                  <Play className="w-4 h-4 mr-1.5" />
                  {isPaused ? "Resume" : "Start Batch"}
                </Button>
              ) : (
                <Button onClick={handlePause} variant="outline" size="sm">
                  <Pause className="w-4 h-4 mr-1.5" />
                  Pause
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setJobs([]);
                  setRawInput("");
                }}
                disabled={isRunning}
              >
                Reset
              </Button>
            </div>

            {/* Job list */}
            <ScrollArea className="max-h-[400px]">
              <div className="space-y-2">
                {jobs.map((job, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between p-3 rounded-lg border text-sm ${
                      job.status === "running"
                        ? "border-primary/30 bg-primary/5"
                        : job.status === "done"
                        ? "border-border/50 bg-card"
                        : job.status === "error"
                        ? "border-destructive/30 bg-destructive/5"
                        : "border-border/30"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {job.status === "running" && (
                        <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                      )}
                      {job.status === "done" && (
                        <Check className="w-4 h-4 text-green-500 shrink-0" />
                      )}
                      {job.status === "error" && (
                        <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                      )}
                      {job.status === "pending" && (
                        <Youtube className="w-4 h-4 text-muted-foreground shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">
                          {job.name || job.url}
                        </p>
                        {job.name && (
                          <p className="text-[10px] text-muted-foreground truncate">{job.url}</p>
                        )}
                        {job.error && (
                          <p className="text-[10px] text-destructive">{job.error}</p>
                        )}
                      </div>
                    </div>

                    {job.status === "done" && job.result && (
                      <a
                        href={job.result.share_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0"
                      >
                        <Badge variant="outline" className="gap-1 text-xs cursor-pointer hover:bg-primary/10">
                          <ExternalLink className="w-3 h-3" />
                          View Report
                        </Badge>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default BatchAuditRunner;
