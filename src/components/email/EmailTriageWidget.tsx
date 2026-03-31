import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail, AlertTriangle, RefreshCw, Loader2,
  CheckCircle2, EyeOff, Inbox, Plus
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
  suggested_action: string | null;
  sync_config_id: string | null;
}

interface SyncConfig {
  id: string;
  provider: string;
  email_address: string;
  display_name: string | null;
  sync_status: string;
  last_sync_at: string | null;
  is_default_send: boolean;
  error_message: string | null;
}

const PRIORITY_CONFIG: Record<string, { color: string; label: string; icon: typeof AlertTriangle }> = {
  high: { color: "text-red-500 bg-red-500/10 border-red-500/20", label: "🔴 Action Required", icon: AlertTriangle },
  medium: { color: "text-amber-500 bg-amber-500/10 border-amber-500/20", label: "🟡 Worth Reading", icon: Mail },
  low: { color: "text-muted-foreground bg-muted/50 border-muted", label: "⚪ Noise", icon: Inbox },
};

export default function EmailTriageWidget() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAll, setShowAll] = useState(false);

  // Fetch connected accounts
  const { data: configs = [], isLoading: configsLoading } = useQuery({
    queryKey: ["email-sync-configs"],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase
        .from("email_sync_config" as any)
        .select("id, provider, email_address, display_name, sync_status, last_sync_at, is_default_send, error_message")
        .eq("user_id", user.id)
        .order("created_at");
      return (data || []) as unknown as SyncConfig[];
    },
    enabled: !!user,
    staleTime: 5 * 60_000,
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
    enabled: !!user && configs.length > 0,
    staleTime: 5 * 60_000,
  });

  // Sync mutation — syncs a specific account
  const syncMutation = useMutation({
    mutationFn: async ({ configId, mode = "recent" }: { configId: string; mode?: string }) => {
      const { data, error } = await supabase.functions.invoke("email-intelligence", {
        body: { action: "sync", config_id: configId, mode, days: mode === "backfill" ? 60 : 1 },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["email-triage"] });
      queryClient.invalidateQueries({ queryKey: ["email-sync-configs"] });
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

  if (configsLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-40 mb-2" />
          <Skeleton className="h-4 w-60" />
        </CardContent>
      </Card>
    );
  }

  // No accounts connected
  if (configs.length === 0) {
    return (
      <Card className="border-dashed border-primary/30">
        <CardContent className="p-6 text-center">
          <Mail className="h-10 w-10 mx-auto text-primary/40 mb-3" />
          <h3 className="text-sm font-semibold text-foreground mb-1">Connect Your Email</h3>
          <p className="text-xs text-muted-foreground mb-3">
            Connect Google or Microsoft to get AI-prioritized email intelligence so you never miss what matters.
          </p>
          <Button
            size="sm"
            onClick={() => window.location.href = "/settings?tab=integrations"}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Connect Account
          </Button>
        </CardContent>
      </Card>
    );
  }

  const highPriority = emails.filter(e => e.priority === "high");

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
            {configs.map(c => (
              <Button
                key={c.id}
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => syncMutation.mutate({ configId: c.id })}
                disabled={syncMutation.isPending}
                title={`Sync ${c.email_address}`}
              >
                {syncMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1 mt-1">
          {configs.map(c => (
            <Badge key={c.id} variant="outline" className="text-[10px] h-5 px-1.5 gap-1">
              {c.provider === "google" ? "G" : "M"} {c.email_address}
              {c.last_sync_at && (
                <span className="text-muted-foreground">
                  · {formatDistanceToNow(new Date(c.last_sync_at), { addSuffix: true })}
                </span>
              )}
            </Badge>
          ))}
        </div>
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
              onClick={() => configs[0] && syncMutation.mutate({ configId: configs[0].id, mode: "backfill" })}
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
                      {email.suggested_action && (
                        <p className="text-[11px] text-primary mt-0.5 italic">
                          → {email.suggested_action}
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
                {showAll ? "Show priority only" : "Show all (incl. low)"}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
