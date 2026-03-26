import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail, AlertTriangle, ArrowRight, RefreshCw, Loader2,
  CheckCircle2, Eye, EyeOff, ExternalLink, Inbox
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

interface TriagedEmail {
  id: string;
  subject: string | null;
  sender_name: string | null;
  sender_email: string | null;
  received_at: string | null;
  priority: string;
  category: string | null;
  ai_summary: string | null;
  action_required: boolean;
  is_dismissed: boolean;
  is_read: boolean;
}

const PRIORITY_CONFIG: Record<string, { color: string; label: string; icon: typeof AlertTriangle }> = {
  high: { color: "text-red-500 bg-red-500/10 border-red-500/20", label: "High", icon: AlertTriangle },
  medium: { color: "text-amber-500 bg-amber-500/10 border-amber-500/20", label: "Medium", icon: Mail },
  low: { color: "text-muted-foreground bg-muted/50 border-muted", label: "Low", icon: Inbox },
};

export default function EmailTriageWidget() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAll, setShowAll] = useState(false);

  // Check if Outlook is connected
  const { data: connection, isLoading: connLoading } = useQuery({
    queryKey: ["outlook-connection"],
    queryFn: async () => {
      if (!user) return null;
      const { data } = await supabase
        .from("outlook_connections" as any)
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      return data as any;
    },
    enabled: !!user,
    staleTime: 5 * 60_000, // reduce when live
  });

  // Fetch triaged emails
  const { data: emails = [], isLoading: emailsLoading } = useQuery({
    queryKey: ["email-triage", showAll],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from("email_triage" as any)
        .select("*")
        .eq("user_id", user.id)
        .eq("is_dismissed", false)
        .order("received_at", { ascending: false });

      if (!showAll) {
        query = query.in("priority", ["high", "medium"]);
      }

      const { data } = await query.limit(20);
      return (data || []) as unknown as TriagedEmail[];
    },
    enabled: !!user && !!connection,
    staleTime: 5 * 60_000, // reduce when live
  });

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async (mode: string = "recent") => {
      const { data, error } = await supabase.functions.invoke("outlook-triage", {
        body: { mode, days: mode === "backfill" ? 60 : 1 },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["email-triage"] });
      if (data.triaged > 0) {
        toast.success(`Scanned ${data.triaged} emails: ${data.high_priority} need attention`);
      } else {
        toast.info(data.message || "No new emails");
      }
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to sync emails");
    },
  });

  // Dismiss email
  const dismissMutation = useMutation({
    mutationFn: async (emailId: string) => {
      await supabase
        .from("email_triage" as any)
        .update({ is_dismissed: true } as any)
        .eq("id", emailId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-triage"] });
    },
  });

  if (connLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-40 mb-2" />
          <Skeleton className="h-4 w-60" />
        </CardContent>
      </Card>
    );
  }

  // Not connected state
  if (!connection) {
    return (
      <Card className="border-dashed border-primary/30">
        <CardContent className="p-6 text-center">
          <Mail className="h-10 w-10 mx-auto text-primary/40 mb-3" />
          <h3 className="text-sm font-semibold text-foreground mb-1">Connect Your Email</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Connect Outlook to get AI-prioritized email alerts so you never miss what matters.
          </p>
          <Button
            size="sm"
            onClick={() => window.location.href = "/settings?tab=integrations"}
          >
            <Mail className="h-3.5 w-3.5 mr-1.5" /> Connect Outlook
          </Button>
        </CardContent>
      </Card>
    );
  }

  const highPriority = emails.filter(e => e.priority === "high");
  const medPriority = emails.filter(e => e.priority === "medium");

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Email Intelligence
            {highPriority.length > 0 && (
              <Badge variant="destructive" className="text-[10px] h-5 px-1.5">
                {highPriority.length} urgent
              </Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => syncMutation.mutate("recent")}
              disabled={syncMutation.isPending}
              title="Sync now"
            >
              {syncMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          {connection.email_address} · Last sync {connection.last_sync_at
            ? formatDistanceToNow(new Date(connection.last_sync_at), { addSuffix: true })
            : "never"}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {emailsLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : emails.length === 0 ? (
          <div className="text-center py-6">
            <CheckCircle2 className="h-8 w-8 mx-auto text-green-500/50 mb-2" />
            <p className="text-sm text-muted-foreground">You're all caught up!</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2"
              onClick={() => syncMutation.mutate("backfill")}
              disabled={syncMutation.isPending}
            >
              {syncMutation.isPending ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : null}
              Scan last 60 days
            </Button>
          </div>
        ) : (
          <>
            {emails.map((email) => {
              const config = PRIORITY_CONFIG[email.priority] || PRIORITY_CONFIG.low;
              const Icon = config.icon;
              return (
                <div
                  key={email.id}
                  className={`p-3 rounded-lg border ${config.color} transition-all hover:shadow-sm`}
                >
                  <div className="flex items-start gap-2">
                    <Icon className="h-4 w-4 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-medium truncate">
                          {email.sender_name || email.sender_email}
                        </span>
                        {email.action_required && (
                          <Badge variant="outline" className="text-[9px] h-4 px-1 border-red-500/30 text-red-500">
                            Action needed
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs font-medium text-foreground truncate">
                        {email.subject}
                      </p>
                      {email.ai_summary && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                          {email.ai_summary}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground">
                          {email.received_at
                            ? formatDistanceToNow(new Date(email.received_at), { addSuffix: true })
                            : ""}
                        </span>
                        {email.category && (
                          <Badge variant="secondary" className="text-[9px] h-4 px-1">
                            {email.category.replace(/_/g, " ")}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 shrink-0"
                      onClick={() => dismissMutation.mutate(email.id)}
                      title="Dismiss"
                    >
                      <EyeOff className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-between pt-1">
              <Button
                size="sm"
                variant="ghost"
                className="text-xs h-7"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll ? "Show priority only" : `Show all (incl. low)`}
              </Button>
              {connection.sync_status === "connected" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs h-7"
                  onClick={() => syncMutation.mutate("backfill")}
                  disabled={syncMutation.isPending}
                >
                  Initial 60-day scan
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
