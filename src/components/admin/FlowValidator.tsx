import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, AlertOctagon, AlertTriangle, Info, Loader2, RefreshCw } from "lucide-react";

interface FlowIssue {
  severity: "critical" | "warning" | "info";
  component: string;
  issue: string;
  suggestion: string;
}

interface FlowReport {
  timestamp: string;
  total_checks: number;
  issues: FlowIssue[];
  summary: string;
  ai_reasoning: string;
}

export default function FlowValidator() {
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<FlowReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("validate-flows", {
        body: { scope: "full" },
      });
      if (fnErr) throw fnErr;
      setReport(data as FlowReport);
    } catch (err: any) {
      setError(err?.message || "Flow validation failed");
    } finally {
      setRunning(false);
    }
  };

  const icon = (s: FlowIssue["severity"]) =>
    s === "critical" ? <AlertOctagon className="h-4 w-4 text-destructive shrink-0" /> :
    s === "warning" ? <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" /> :
    <Info className="h-4 w-4 text-blue-500 shrink-0" />;

  const severityBadge = (s: FlowIssue["severity"]) => {
    const variants: Record<string, "destructive" | "outline" | "secondary"> = {
      critical: "destructive",
      warning: "outline",
      info: "secondary",
    };
    return <Badge variant={variants[s]} className="text-[10px] capitalize">{s}</Badge>;
  };

  const criticals = report?.issues.filter(i => i.severity === "critical").length ?? 0;
  const warnings = report?.issues.filter(i => i.severity === "warning").length ?? 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-muted-foreground" />
            AI Flow Validator
          </CardTitle>
          <Button size="sm" variant="outline" onClick={run} disabled={running} className="h-7 text-xs gap-1.5">
            {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
            {running ? "Analyzing…" : "Validate Flows"}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {!report && !error && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            AI-powered validation of workflows, campaigns, credentials, and data integrity.
          </p>
        )}

        {report && (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={criticals === 0 ? "default" : "destructive"} className="text-[10px]">
                {report.total_checks} checks
              </Badge>
              {criticals > 0 && <Badge variant="destructive" className="text-[10px]">{criticals} critical</Badge>}
              {warnings > 0 && <Badge variant="outline" className="text-[10px]">{warnings} warnings</Badge>}
              {report.issues.length === 0 && <Badge className="text-[10px] bg-emerald-600">All clear</Badge>}
            </div>

            {report.issues.length > 0 && (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {report.issues.map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-md bg-secondary/30 px-3 py-2">
                    {icon(issue.severity)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium leading-none">{issue.component}</p>
                        {severityBadge(issue.severity)}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">{issue.issue}</p>
                      <p className="text-[11px] text-primary/70 mt-0.5 italic">→ {issue.suggestion}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {report.ai_reasoning && (
              <div className="rounded-md bg-primary/5 border border-primary/10 px-3 py-2">
                <p className="text-[10px] font-medium text-primary/70 mb-1">AI Analysis</p>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{report.ai_reasoning}</p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
