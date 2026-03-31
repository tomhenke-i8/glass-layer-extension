import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Mail, Plus, Trash2, RefreshCw, Loader2, Star,
  AlertCircle, CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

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

export default function EmailAccountManager() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);

  // Fetch connected accounts
  const { data: configs = [], isLoading } = useQuery({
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
  });

  // Handle OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const stateRaw = params.get("state");

    if (!code || !stateRaw) return;

    let provider: string;
    try {
      const state = JSON.parse(stateRaw);
      provider = state.provider;
    } catch {
      return;
    }

    // Clean URL
    window.history.replaceState({}, "", window.location.pathname);

    // Exchange code
    const exchangeCode = async () => {
      setConnectingProvider(provider);
      try {
        const { data, error } = await supabase.functions.invoke("email-connect", {
          body: {
            action: "exchange_code",
            provider,
            code,
            redirect_uri: `${window.location.origin}/settings`,
          },
        });
        if (error) throw error;
        if (data.error) throw new Error(data.error);

        toast.success(`Connected ${data.email} successfully!`);
        queryClient.invalidateQueries({ queryKey: ["email-sync-configs"] });
      } catch (err: any) {
        toast.error(`Failed to connect: ${err.message}`);
      } finally {
        setConnectingProvider(null);
      }
    };

    exchangeCode();
  }, []);

  // Connect account
  const connectMutation = useMutation({
    mutationFn: async (provider: string) => {
      setConnectingProvider(provider);
      const { data, error } = await supabase.functions.invoke("email-connect", {
        body: {
          action: "get_auth_url",
          provider,
          redirect_uri: `${window.location.origin}/settings`,
        },
      });
      if (error) throw error;
      if (data.error) throw new Error(data.error);
      window.location.href = data.url;
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to start connection");
      setConnectingProvider(null);
    },
  });

  // Disconnect account
  const disconnectMutation = useMutation({
    mutationFn: async (configId: string) => {
      const { data, error } = await supabase.functions.invoke("email-connect", {
        body: { action: "disconnect", config_id: configId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast.success("Account disconnected");
      queryClient.invalidateQueries({ queryKey: ["email-sync-configs"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to disconnect");
    },
  });

  // Sync account
  const syncMutation = useMutation({
    mutationFn: async (configId: string) => {
      const { data, error } = await supabase.functions.invoke("email-intelligence", {
        body: { action: "sync", config_id: configId, mode: "recent" },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["email-triage"] });
      queryClient.invalidateQueries({ queryKey: ["email-sync-configs"] });
      toast.success(`Synced: ${data.triaged} emails processed, ${data.high_priority} need attention`);
    },
    onError: (err: any) => {
      toast.error(err.message || "Sync failed");
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-6 w-48 mb-4" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Mail className="h-4 w-4 text-primary" />
          Email Accounts
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Connect your Google and Microsoft email accounts for AI-powered triage and unified inbox.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Connected accounts */}
        {configs.map((config) => (
          <div
            key={config.id}
            className="flex items-center gap-3 p-3 rounded-lg border bg-card"
          >
            <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">
              {config.provider === "google" ? "G" : "M"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium truncate">{config.email_address}</span>
                {config.is_default_send && (
                  <Star className="h-3 w-3 text-amber-500 shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="outline" className="text-[10px] h-4 px-1.5 capitalize">
                  {config.provider}
                </Badge>
                {config.sync_status === "connected" && (
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 text-green-600 border-green-600/30">
                    <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" /> Connected
                  </Badge>
                )}
                {config.sync_status === "syncing" && (
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 text-blue-500">
                    <Loader2 className="h-2.5 w-2.5 mr-0.5 animate-spin" /> Syncing
                  </Badge>
                )}
                {config.sync_status === "error" && (
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 text-red-500 border-red-500/30">
                    <AlertCircle className="h-2.5 w-2.5 mr-0.5" /> Error
                  </Badge>
                )}
                {config.last_sync_at && (
                  <span className="text-[10px] text-muted-foreground">
                    Last sync {formatDistanceToNow(new Date(config.last_sync_at), { addSuffix: true })}
                  </span>
                )}
              </div>
              {config.error_message && (
                <p className="text-[11px] text-red-500 mt-1">{config.error_message}</p>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => syncMutation.mutate(config.id)}
                disabled={syncMutation.isPending}
                title="Sync now"
              >
                {syncMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => {
                  if (confirm(`Disconnect ${config.email_address}?`)) {
                    disconnectMutation.mutate(config.id);
                  }
                }}
                disabled={disconnectMutation.isPending}
                title="Disconnect"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}

        {/* Connect buttons */}
        <div className="flex gap-2 pt-1">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => connectMutation.mutate("google")}
            disabled={!!connectingProvider}
          >
            {connectingProvider === "google" ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5 mr-1.5" />
            )}
            Google
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => connectMutation.mutate("microsoft")}
            disabled={!!connectingProvider}
          >
            {connectingProvider === "microsoft" ? (
              <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5 mr-1.5" />
            )}
            Microsoft
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
