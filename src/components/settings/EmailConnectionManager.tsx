import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, Plus, Trash2, Check, AlertCircle, Loader2, Star, Chrome } from "lucide-react";
import OutlookConnectButton from "@/components/email/OutlookConnectButton";

interface EmailConnection {
  id: string;
  provider: string;
  label: string;
  email_address: string;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_username: string | null;
  is_active: boolean;
  is_default: boolean;
  total_sends: number | null;
  last_send_at: string | null;
  last_verified_at: string | null;
  created_at: string;
}

const SMTP_PRESETS: Record<string, { host: string; port: number; label: string }> = {
  gmail: { host: "smtp.gmail.com", port: 587, label: "Gmail" },
  outlook: { host: "smtp.office365.com", port: 587, label: "Outlook / Microsoft 365" },
  yahoo: { host: "smtp.mail.yahoo.com", port: 587, label: "Yahoo Mail" },
  custom: { host: "", port: 587, label: "Custom SMTP" },
};

export default function EmailConnectionManager() {
  const [connections, setConnections] = useState<EmailConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);

  const withTimeout = useCallback(async <T,>(request: PromiseLike<T>, timeoutMs = 12000): Promise<T> => {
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

  // Form state
  const [provider, setProvider] = useState("gmail");
  const [label, setLabel] = useState("");
  const [emailAddress, setEmailAddress] = useState("");
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUsername, setSmtpUsername] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");

  const fetchConnections = useCallback(async () => {
    try {
      setLoadError(false);
      const { data: { user } } = await withTimeout(supabase.auth.getUser());
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await withTimeout(
        supabase
          .from("user_email_connections" as any)
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      );

      if (!error && data) {
        setConnections(data as unknown as EmailConnection[]);
      } else if (error) {
        throw error;
      }
    } catch (e) {
      console.error("Failed to fetch email connections:", e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [withTimeout]);

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const handleProviderChange = (val: string) => {
    setProvider(val);
    const preset = SMTP_PRESETS[val];
    if (preset) {
      setSmtpHost(preset.host);
      setSmtpPort(preset.port);
      if (!label) setLabel(preset.label);
    }
  };

  const resetForm = () => {
    setProvider("gmail");
    setLabel("");
    setEmailAddress("");
    setSmtpHost("smtp.gmail.com");
    setSmtpPort(587);
    setSmtpUsername("");
    setSmtpPassword("");
  };

  const handleGmailOAuth = async () => {
    setOauthLoading(true);
    try {
      const { data: { session } } = await withTimeout(supabase.auth.getSession());
      if (!session) {
        toast.error("Please sign in first");
        return;
      }

      const redirectUri = `${window.location.origin}/settings?gmail_callback=true`;

      const { data, error } = await withTimeout(
        supabase.functions.invoke("gmail-oauth", {
          body: { action: "authorize", redirect_uri: redirectUri },
        }),
      );

      if (error || !data?.auth_url) {
        toast.error(data?.error || "Failed to start Gmail OAuth");
        return;
      }

      window.location.href = data.auth_url;
    } catch (err) {
      console.error("Gmail OAuth error:", err);
      toast.error("Connection request timed out. Please try again.");
    } finally {
      setOauthLoading(false);
    }
  };

  // Handle OAuth callback (Gmail or Outlook)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const isOutlookCallback = params.get("outlook_callback") === "true" || state === "outlook_connect";
    const isGmailCallback = params.get("gmail_callback") === "true";

    if (code && isOutlookCallback) {
      (async () => {
        try {
          const { data, error } = await supabase.functions.invoke("outlook-oauth", {
            body: {
              action: "callback",
              code,
              state,
              redirect_uri: `${window.location.origin}/settings?outlook_callback=true`,
            },
          });

          if (error || !data?.success) {
            toast.error(data?.error || "Outlook connection failed");
          } else {
            toast.success(`Connected ${data.email} via Microsoft OAuth!`);
            // Trigger initial backfill
            supabase.functions.invoke("outlook-triage", {
              body: { mode: "backfill", days: 60 },
            }).then(({ data: triageData }) => {
              if (triageData?.triaged > 0) {
                toast.info(`Scanned ${triageData.triaged} emails — ${triageData.high_priority || 0} need attention`);
              }
            }).catch(() => {});
          }
        } catch (err) {
          console.error("Outlook callback error:", err);
          toast.error("Failed to complete Outlook connection");
        }
        window.history.replaceState({}, "", "/settings");
      })();
    } else if (code && (isGmailCallback || (!isOutlookCallback && Boolean(code)))) {
      (async () => {
        try {
          const { data, error } = await supabase.functions.invoke("gmail-oauth", {
            body: {
              action: "callback",
              code,
              state,
              redirect_uri: `${window.location.origin}/settings?gmail_callback=true`,
            },
          });

          if (error || !data?.success) {
            toast.error(data?.error || "Gmail connection failed");
          } else {
            toast.success(`Connected ${data.email} via Google OAuth!`);
            fetchConnections();
          }
        } catch (err) {
          console.error("Gmail callback error:", err);
          toast.error("Failed to complete Gmail connection");
        }

        window.history.replaceState({}, "", "/settings");
      })();
    }
  }, [fetchConnections]);

  const handleSave = async () => {
    if (!emailAddress.trim()) {
      toast.error("Email address is required");
      return;
    }

    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(false); return; }

    const isFirst = connections.length === 0;

    const { error } = await supabase
      .from("user_email_connections" as any)
      .insert({
        user_id: user.id,
        provider,
        label: label || SMTP_PRESETS[provider]?.label || "My Email",
        email_address: emailAddress,
        smtp_host: smtpHost || null,
        smtp_port: smtpPort,
        smtp_username: smtpUsername || emailAddress,
        smtp_password_encrypted: smtpPassword || null,
        is_default: isFirst,
      } as any);

    if (error) {
      toast.error("Failed to save connection");
      console.error(error);
    } else {
      toast.success("Email connection added!");
      resetForm();
      setShowAdd(false);
      fetchConnections();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("user_email_connections" as any)
      .delete()
      .eq("id", id);

    if (!error) {
      toast.success("Connection removed");
      fetchConnections();
    }
  };

  const handleSetDefault = async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Unset all defaults first
    await supabase
      .from("user_email_connections" as any)
      .update({ is_default: false } as any)
      .eq("user_id", user.id);

    // Set the new default
    await supabase
      .from("user_email_connections" as any)
      .update({ is_default: true } as any)
      .eq("id", id);

    toast.success("Default email updated");
    fetchConnections();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center p-8 gap-2">
        <AlertCircle className="h-6 w-6 text-warning" />
        <p className="text-sm text-muted-foreground">Could not load email connections.</p>
        <Button size="sm" variant="outline" onClick={() => { setLoading(true); fetchConnections(); }}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Your Email Accounts
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Connect your email so Glass AI agents can send on your behalf.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <OutlookConnectButton />
          <Button size="sm" onClick={handleGmailOAuth} disabled={oauthLoading} className="gap-1.5">
            {oauthLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Chrome className="h-3 w-3" />}
            Gmail OAuth
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowAdd(true)}>
            <Plus className="h-3 w-3 mr-1" /> SMTP
          </Button>
        </div>
      </div>

      {connections.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-6 text-center">
            <Mail className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium text-foreground">No email accounts connected</p>
            <p className="text-xs text-muted-foreground mt-1">
              Connect via Google OAuth or add your SMTP credentials manually.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 mt-3">
              <Button size="sm" onClick={handleGmailOAuth} disabled={oauthLoading} className="gap-2">
                {oauthLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Chrome className="h-3 w-3" />}
                Connect Gmail (OAuth)
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAdd(true)}>
                <Plus className="h-3 w-3 mr-1" /> Manual SMTP
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {connections.map((conn) => (
            <Card key={conn.id}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{conn.email_address}</span>
                    {conn.is_default && (
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        <Star className="h-2.5 w-2.5 mr-0.5" /> Default
                      </Badge>
                    )}
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {conn.provider.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {conn.label} · {conn.total_sends || 0} sends
                    {conn.last_send_at && ` · Last: ${new Date(conn.last_send_at).toLocaleDateString()}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!conn.is_default && (
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleSetDefault(conn.id)} title="Set as default">
                      <Star className="h-3 w-3" />
                    </Button>
                  )}
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleDelete(conn.id)} title="Remove">
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Connection Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" /> Connect Email Account
            </DialogTitle>
            <DialogDescription>
              Add your email so Glass AI can send messages on your behalf.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Provider Select */}
            <div>
              <Label className="text-xs">Email Provider</Label>
              <Select value={provider} onValueChange={handleProviderChange}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gmail">Gmail</SelectItem>
                  <SelectItem value="outlook">Outlook / Microsoft 365</SelectItem>
                  <SelectItem value="yahoo">Yahoo Mail</SelectItem>
                  <SelectItem value="custom">Custom SMTP</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Email Address */}
            <div>
              <Label className="text-xs">Email Address</Label>
              <Input
                type="email"
                placeholder="you@example.com"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="mt-1"
              />
            </div>

            {/* App Password / SMTP Password */}
            <div>
              <Label className="text-xs">
                {provider === "gmail" ? "App Password" : provider === "outlook" ? "App Password" : "SMTP Password"}
              </Label>
              <Input
                type="password"
                placeholder={provider === "gmail" ? "xxxx xxxx xxxx xxxx" : "••••••••"}
                value={smtpPassword}
                onChange={(e) => setSmtpPassword(e.target.value)}
                className="mt-1 font-mono text-xs"
              />
              {provider === "gmail" && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener" className="text-primary hover:underline">
                    Generate a Gmail App Password →
                  </a>
                  {" "}(requires 2-Step Verification)
                </p>
              )}
              {provider === "outlook" && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  <a href="https://account.live.com/proofs/AppPassword" target="_blank" rel="noopener" className="text-primary hover:underline">
                    Generate an Outlook App Password →
                  </a>
                </p>
              )}
            </div>

            {/* Custom SMTP fields */}
            {provider === "custom" && (
              <>
                <div>
                  <Label className="text-xs">Display Label</Label>
                  <Input
                    placeholder="Work Email"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <Label className="text-xs">SMTP Host</Label>
                    <Input
                      placeholder="smtp.example.com"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Port</Label>
                    <Input
                      type="number"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(parseInt(e.target.value) || 587)}
                      className="mt-1 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">SMTP Username</Label>
                  <Input
                    placeholder="username (or email)"
                    value={smtpUsername}
                    onChange={(e) => setSmtpUsername(e.target.value)}
                    className="mt-1 text-xs"
                  />
                </div>
              </>
            )}

            {/* Security Notice */}
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex gap-2">
                <AlertCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="text-[11px] text-muted-foreground">
                  <p className="font-medium text-foreground mb-0.5">Your credentials are encrypted</p>
                  <p>Stored securely and only used when your agent needs to send an email. You can revoke access anytime.</p>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setShowAdd(false); }}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !emailAddress.trim()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Check className="h-4 w-4 mr-1" />}
              Connect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
