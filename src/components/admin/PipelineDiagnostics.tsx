import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, CheckCircle2, XCircle, AlertTriangle, Loader2, RefreshCw } from "lucide-react";

interface CheckResult {
  name: string;
  status: "pass" | "fail" | "warn";
  detail: string;
}

export default function PipelineDiagnostics() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ranAt, setRanAt] = useState<string | null>(null);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("test-outreach-pipeline", { body: {} });
      if (fnErr) throw fnErr;

      const checks: CheckResult[] = [];
      const r = data?.results || data;

      // Normalize the response into a flat check list
      if (Array.isArray(r)) {
        r.forEach((item: any) => {
          checks.push({
            name: item.check || item.name || "Unknown",
            status: item.ok === true || item.status === "pass" ? "pass" : item.status === "warn" ? "warn" : "fail",
            detail: item.detail || item.message || item.error || (item.ok ? "OK" : "Failed"),
          });
        });
      } else if (typeof r === "object" && r !== null) {
        Object.entries(r).forEach(([key, val]: [string, any]) => {
          if (typeof val === "object" && val !== null) {
            checks.push({
              name: val.check || key,
              status: val.ok === true || val.status === "pass" ? "pass" : val.status === "warn" ? "warn" : "fail",
              detail: val.detail || val.message || val.error || JSON.stringify(val),
            });
          } else {
            checks.push({ name: key, status: val ? "pass" : "fail", detail: String(val) });
          }
        });
      }

      setResults(checks.length > 0 ? checks : [{ name: "Response", status: "warn", detail: JSON.stringify(data).slice(0, 200) }]);
      setRanAt(new Date().toLocaleTimeString());
    } catch (err: any) {
      setError(err?.message || "Diagnostic failed");
    } finally {
      setRunning(false);
    }
  };

  const icon = (s: CheckResult["status"]) =>
    s === "pass" ? <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> :
    s === "warn" ? <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" /> :
    <XCircle className="h-4 w-4 text-destructive shrink-0" />;

  const passCount = results?.filter(r => r.status === "pass").length ?? 0;
  const total = results?.length ?? 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
            Pipeline Health Check
          </CardTitle>
          <div className="flex items-center gap-2">
            {ranAt && <span className="text-[10px] text-muted-foreground">Last run {ranAt}</span>}
            <Button size="sm" variant="outline" onClick={run} disabled={running} className="h-7 text-xs gap-1.5">
              {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
              {running ? "Running…" : "Run Diagnostics"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {error && (
          <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {!results && !error && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Click "Run Diagnostics" to validate database, mailbox, and pipeline connectivity.
          </p>
        )}

        {results && (
          <>
            <div className="flex items-center gap-2 mb-3">
              <Badge variant={passCount === total ? "default" : "destructive"} className="text-[10px]">
                {passCount}/{total} passing
              </Badge>
            </div>
            <div className="space-y-1.5">
              {results.map((r, i) => (
                <div key={i} className="flex items-start gap-2 rounded-md bg-secondary/30 px-3 py-2">
                  {icon(r.status)}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium leading-none">{r.name}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 break-words">{r.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
