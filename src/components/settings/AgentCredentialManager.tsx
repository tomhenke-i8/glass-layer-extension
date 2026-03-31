import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Key, Plus, Trash2, Shield, Zap, AlertTriangle, ExternalLink } from "lucide-react";

interface Credential {
  id: string;
  service_name: string;
  service_label: string;
  scopes: string[];
  metadata: Record<string, unknown>;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
}

interface TierLimits {
  max_connected_services: number;
  max_daily_actions: number;
  max_autonomy_level: string;
}

const SERVICE_OPTIONS = [
  { value: "twitter", label: "X (Twitter)", icon: "𝕏" },
  { value: "linkedin", label: "LinkedIn", icon: "in" },
  { value: "gmail", label: "Gmail", icon: "✉" },
  { value: "slack", label: "Slack", icon: "#" },
  { value: "github", label: "GitHub", icon: "⌥" },
  { value: "custom", label: "Custom API", icon: "🔑" },
];

const AUTONOMY_LABELS: Record<string, { label: string; color: string }> = {
  read: { label: "Read Only", color: "text-info" },
  draft: { label: "Draft & Review", color: "text-warning" },
  act: { label: "Act", color: "text-success" },
  autopilot: { label: "Autopilot", color: "text-primary" },
};

export function AgentCredentialManager() {
  const { subscription } = useAuth();
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [limits, setLimits] = useState<TierLimits | null>(null);
  const [currentUsage, setCurrentUsage] = useState({ connected_services: 0, daily_actions_used: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newService, setNewService] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newToken, setNewToken] = useState("");
  const [saving, setSaving] = useState(false);

  const withTimeout = useCallback(async <T,>(request: PromiseLike<T>, timeoutMs = 10000): Promise<T> => {
    return await new Promise<T>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Request timed out")), timeoutMs);
      Promise.resolve(request)
        .then((value) => {
          window.clearTimeout(timer);
          resolve(value);
        })
        .catch((error) => {
          window.clearTimeout(timer);
          reject(error);
        });
    });
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoadError(false);
      const [credRes, limitRes] = await Promise.all([
        withTimeout(supabase.functions.invoke("credential-vault", { body: { action: "list" } })),
        withTimeout(supabase.functions.invoke("credential-vault", { body: { action: "get_limits" } })),
      ]);
      if (credRes.data?.credentials) setCredentials(credRes.data.credentials);
      if (limitRes.data?.limits) setLimits(limitRes.data.limits);
      if (limitRes.data?.current) setCurrentUsage(limitRes.data.current);
    } catch (e) {
      console.error("Failed to fetch credentials:", e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [withTimeout]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!newService || !newToken) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("credential-vault", {
        body: {
          action: "store",
          service_name: newService,
          service_label: newLabel || newService,
          access_token: newToken,
        },
      });
      if (error || data?.error) throw new Error(data?.error || "Failed to store credential");
      toast.success("Credential connected successfully");
      setAddOpen(false);
      setNewService("");
      setNewLabel("");
      setNewToken("");
      fetchData();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await supabase.functions.invoke("credential-vault", {
        body: { action: "delete", credential_id: id },
      });
      toast.success("Credential removed");
      fetchData();
    } catch {
      toast.error("Failed to remove credential");
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent mx-auto" />
        </CardContent>
      </Card>
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardContent className="p-6 text-center space-y-2">
          <AlertTriangle className="h-6 w-6 text-warning mx-auto" />
          <p className="text-sm text-muted-foreground">Could not load credential vault.</p>
          <Button size="sm" variant="outline" onClick={() => { setLoading(true); fetchData(); }}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const tier = subscription.tier || "free";
  const autonomy = limits?.max_autonomy_level || "draft";
  const servicesUsed = currentUsage.connected_services;
  const servicesMax = limits?.max_connected_services || 2;
  const actionsUsed = currentUsage.daily_actions_used;
  const actionsMax = limits?.max_daily_actions || 10;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Key className="h-4 w-4" />
                Agent Credential Vault
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Connect your accounts so agents can act on your behalf
              </CardDescription>
            </div>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1.5 text-xs" disabled={servicesUsed >= servicesMax}>
                  <Plus className="h-3.5 w-3.5" />
                  Connect
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Connect a Service</DialogTitle>
                  <DialogDescription>
                    Your agent will act as you on this service. Tokens are stored server-side and never exposed to the browser.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs">Service</Label>
                    <Select value={newService} onValueChange={setNewService}>
                      <SelectTrigger><SelectValue placeholder="Choose service..." /></SelectTrigger>
                      <SelectContent>
                        {SERVICE_OPTIONS.map(s => (
                          <SelectItem key={s.value} value={s.value}>
                            <span className="mr-2">{s.icon}</span>{s.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Label (optional)</Label>
                    <Input
                      placeholder="e.g. @yourhandle"
                      value={newLabel}
                      onChange={e => setNewLabel(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">API Key / Access Token</Label>
                    <Input
                      type="password"
                      placeholder="Paste your token..."
                      value={newToken}
                      onChange={e => setNewToken(e.target.value)}
                    />
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                      <Shield className="h-3 w-3" />
                      Encrypted & stored server-side only. Never sent to your browser.
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAdd} disabled={!newService || !newToken || saving}>
                    {saving ? "Connecting..." : "Connect Service"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Tier usage indicators */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Services</span>
                <span>{servicesUsed}/{servicesMax}</span>
              </div>
              <Progress value={(servicesUsed / servicesMax) * 100} className="h-1.5" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Actions today</span>
                <span>{actionsUsed}/{actionsMax}</span>
              </div>
              <Progress value={(actionsUsed / actionsMax) * 100} className="h-1.5" />
            </div>
            <div className="space-y-1">
              <div className="text-muted-foreground">Autonomy</div>
              <Badge variant="outline" className={`text-[10px] ${AUTONOMY_LABELS[autonomy]?.color}`}>
                {AUTONOMY_LABELS[autonomy]?.label || autonomy}
              </Badge>
            </div>
          </div>

          {servicesUsed >= servicesMax && (
            <div className="flex items-center gap-2 text-xs text-warning bg-warning/10 p-2 rounded-md">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Service limit reached on {tier} plan.</span>
              <Button variant="link" size="sm" className="text-xs h-auto p-0 text-primary" asChild>
                <a href="/plans">Upgrade</a>
              </Button>
            </div>
          )}

          {/* Credential list */}
          {credentials.length === 0 ? (
            <div className="text-center py-6 text-xs text-muted-foreground">
              <Zap className="h-8 w-8 mx-auto mb-2 opacity-30" />
              No services connected yet. Connect one to let your agents act on your behalf.
            </div>
          ) : (
            <div className="space-y-2">
              {credentials.map(cred => {
                const svc = SERVICE_OPTIONS.find(s => s.value === cred.service_name);
                return (
                  <div
                    key={cred.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">{svc?.icon || "🔑"}</span>
                      <div>
                        <div className="text-sm font-medium">{svc?.label || cred.service_name}</div>
                        <div className="text-[10px] text-muted-foreground">
                          {cred.service_label}
                          {cred.last_used_at && (
                            <> · Last used {new Date(cred.last_used_at).toLocaleDateString()}</>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={cred.is_active ? "default" : "secondary"} className="text-[10px]">
                        {cred.is_active ? "Active" : "Revoked"}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => handleRevoke(cred.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
