import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AlertTriangle, CheckCircle, Clock, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { toast } from "sonner";

interface ErrorReport {
  id: string;
  error_type: string;
  error_message: string | null;
  page_route: string | null;
  component: string | null;
  http_status: number | null;
  coaching_shown: boolean;
  resolved: boolean;
  created_at: string;
  metadata: Record<string, unknown> | null;
}

export default function ErrorReportsPanel() {
  const { user } = useAuth();

  const { data: reports = [], isLoading, refetch } = useQuery({
    queryKey: ["error-reports-admin"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("error_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []) as ErrorReport[];
    },
    enabled: !!user,
  });

  const handleResolve = async (id: string) => {
    const { error } = await (supabase as any)
      .from("error_reports")
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error("Failed to resolve");
    else {
      toast.success("Marked as resolved");
      refetch();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const unresolved = reports.filter((r) => !r.resolved);
  const resolved = reports.filter((r) => r.resolved);

  const typeCounts = unresolved.reduce<Record<string, number>>((acc, r) => {
    acc[r.error_type] = (acc[r.error_type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="py-3 px-4">
            <div className="text-2xl font-bold text-destructive">{unresolved.length}</div>
            <div className="text-xs text-muted-foreground">Unresolved</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 px-4">
            <div className="text-2xl font-bold text-muted-foreground">{resolved.length}</div>
            <div className="text-xs text-muted-foreground">Resolved</div>
          </CardContent>
        </Card>
        {Object.entries(typeCounts).slice(0, 2).map(([type, count]) => (
          <Card key={type}>
            <CardContent className="py-3 px-4">
              <div className="text-2xl font-bold">{count}</div>
              <div className="text-xs text-muted-foreground truncate">{type.replace(/_/g, " ")}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Error list */}
      <div className="space-y-2">
        {unresolved.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No unresolved errors</p>
          </div>
        )}
        {unresolved.map((report) => (
          <Card key={report.id} className="group">
            <CardHeader className="py-3 px-4 flex flex-row items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />
                  <Badge variant="outline" className="text-xs">{report.error_type.replace(/_/g, " ")}</Badge>
                  {report.http_status && (
                    <Badge variant="secondary" className="text-xs">{report.http_status}</Badge>
                  )}
                  {report.coaching_shown && (
                    <Badge className="text-xs bg-primary/10 text-primary border-primary/20">coached</Badge>
                  )}
                </div>
                <p className="text-sm text-foreground truncate">{report.error_message || "No message"}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  {report.page_route && <span>{report.page_route}</span>}
                  {report.component && <span>• {report.component}</span>}
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {format(new Date(report.created_at), "MMM d, h:mm a")}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="opacity-0 group-hover:opacity-100 text-xs"
                onClick={() => handleResolve(report.id)}
              >
                Resolve
              </Button>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
