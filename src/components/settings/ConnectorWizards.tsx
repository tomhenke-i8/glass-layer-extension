import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Mail, Phone, MessageCircle, Send,
  Lock, ExternalLink, Check, ChevronRight, QrCode, Bot, Zap, Loader2,
} from "lucide-react";

interface ConnectorConfig {
  id: string;
  name: string;
  icon: React.ElementType;
  description: string;
  tier: "simple" | "advanced";
  status: "available" | "coming_soon" | "connected";
  setupType: "auto" | "guided";
}

const CONNECTORS: ConnectorConfig[] = [
  {
    id: "gmail",
    name: "Gmail",
    icon: Mail,
    description: "Read, send, and draft emails via Google OAuth",
    tier: "simple",
    status: "coming_soon",
    setupType: "auto",
  },
  {
    id: "twilio",
    name: "Twilio SMS & Voice",
    icon: Phone,
    description: "Send SMS, make calls via automated subaccount setup",
    tier: "simple",
    status: "coming_soon",
    setupType: "auto",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: MessageCircle,
    description: "Connect WhatsApp via QR scan for messaging automation",
    tier: "advanced",
    status: "coming_soon",
    setupType: "guided",
  },
  {
    id: "telegram",
    name: "Telegram",
    icon: Send,
    description: "Connect a Telegram bot via BotFather token",
    tier: "advanced",
    status: "coming_soon",
    setupType: "guided",
  },
];

function ConnectorCard({
  connector,
  onSetup,
  locked,
}: {
  connector: ConnectorConfig;
  onSetup: (id: string) => void;
  locked: boolean;
}) {
  const Icon = connector.icon;
  const isComingSoon = connector.status === "coming_soon";
  const isConnected = connector.status === "connected";

  return (
    <Card className={`transition-all ${locked ? "opacity-60" : ""}`}>
      <CardContent className="p-4 flex items-start gap-4">
        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-sm font-semibold text-foreground">{connector.name}</h4>
            <Badge variant="outline" className="text-[10px]">
              {connector.setupType === "auto" ? "Auto Setup" : "Guided"}
            </Badge>
            {connector.tier === "advanced" && (
              <Badge variant="secondary" className="text-[10px]">Pro+</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{connector.description}</p>
          <div className="mt-2">
            {isConnected ? (
              <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                <Check className="h-3 w-3 mr-1" /> Connected
              </Badge>
            ) : isComingSoon ? (
              <Badge variant="outline" className="text-muted-foreground">Coming Soon</Badge>
            ) : locked ? (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Lock className="h-3 w-3" />
                <span>Upgrade to {connector.tier === "advanced" ? "Pro" : "Starter"} to unlock</span>
              </div>
            ) : (
              <Button size="sm" variant="outline" onClick={() => onSetup(connector.id)}>
                <Zap className="h-3 w-3 mr-1" /> Set Up
                <ChevronRight className="h-3 w-3 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ===== Gmail Wizard =====
function GmailWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("gmail-oauth", {
        body: {
          action: "authorize",
          redirect_uri: `${window.location.origin}/settings?gmail_callback=true`,
        },
      });

      if (error || !data?.auth_url) {
        toast.error(data?.error || "Failed to start Gmail OAuth");
        setLoading(false);
        return;
      }

      window.location.href = data.auth_url;
    } catch (err) {
      console.error("Gmail OAuth error:", err);
      toast.error("Could not connect to Gmail");
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" /> Connect Gmail
          </DialogTitle>
          <DialogDescription>
            Glass AI will request read/send access via Google OAuth.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-sm font-medium text-foreground mb-1">What Glass AI will access:</p>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Read emails for context</li>
                <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Send emails on your behalf</li>
                <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Create drafts</li>
              </ul>
            </div>
            <p className="text-xs text-muted-foreground">
              You can revoke access at any time from your Google Account settings.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleConnect} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <ExternalLink className="h-4 w-4 mr-1" />}
            Connect with Google
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Twilio Wizard =====
function TwilioWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-primary" /> Connect Twilio
          </DialogTitle>
          <DialogDescription>
            Automated subaccount setup for SMS & voice capabilities.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {step === 0 && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm font-medium text-foreground mb-1">Auto-provisioned for you:</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Twilio subaccount</li>
                  <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Low-volume brand registration</li>
                  <li className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" /> Phone number for SMS & calls</li>
                </ul>
              </div>
              <p className="text-xs text-muted-foreground">
                Usage is billed through your Glass AI subscription. No separate Twilio account needed.
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="text-center space-y-3">
              <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                <Check className="h-8 w-8 text-green-500" />
              </div>
              <p className="text-sm font-medium">Twilio connected!</p>
              <p className="text-xs text-muted-foreground">SMS & voice are now available for your agents.</p>
            </div>
          )}
        </div>
        <DialogFooter>
          {step === 0 ? (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={() => { toast.info("Twilio auto-provisioning would run here"); setStep(1); }}>
                <Zap className="h-4 w-4 mr-1" /> Auto-Setup
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== WhatsApp Wizard =====
function WhatsAppWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" /> Connect WhatsApp
          </DialogTitle>
          <DialogDescription>Link your WhatsApp account via QR code.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-foreground font-medium">Step 1: Scan QR Code</p>
              <div className="h-48 w-48 mx-auto rounded-lg bg-muted border-2 border-dashed border-border flex items-center justify-center">
                <QrCode className="h-16 w-16 text-muted-foreground" />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Open WhatsApp → Settings → Linked Devices → Link a Device
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="text-center space-y-3">
              <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                <Check className="h-8 w-8 text-green-500" />
              </div>
              <p className="text-sm font-medium">WhatsApp linked!</p>
              <p className="text-xs text-muted-foreground">Your agent can now send WhatsApp messages.</p>
            </div>
          )}
        </div>
        <DialogFooter>
          {step === 0 ? (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={() => { toast.info("WhatsApp linking would complete here"); setStep(1); }}>
                I've Scanned the QR
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Telegram Wizard =====
function TelegramWizard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [token, setToken] = useState("");
  const [step, setStep] = useState(0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-primary" /> Connect Telegram
          </DialogTitle>
          <DialogDescription>Link a Telegram bot via BotFather token.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {step === 0 && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                <p className="text-sm font-medium text-foreground">How to get your token:</p>
                <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Open Telegram and search for <strong>@BotFather</strong></li>
                  <li>Send <code className="bg-muted px-1 rounded">/newbot</code> and follow prompts</li>
                  <li>Copy the bot token provided</li>
                </ol>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Bot Token</label>
                <Input
                  type="password"
                  placeholder="123456789:ABCdefGHI..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="mt-1 font-mono text-xs"
                />
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="text-center space-y-3">
              <div className="h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                <Bot className="h-8 w-8 text-green-500" />
              </div>
              <p className="text-sm font-medium">Telegram bot connected!</p>
              <p className="text-xs text-muted-foreground">Your agent can now send Telegram messages.</p>
            </div>
          )}
        </div>
        <DialogFooter>
          {step === 0 ? (
            <>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button disabled={!token.trim()} onClick={() => { toast.info("Telegram bot token would be validated here"); setStep(1); }}>
                Connect Bot
              </Button>
            </>
          ) : (
            <Button onClick={onClose}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ===== Main Connector Section =====
export default function ConnectorWizards() {
  const { isFreeTier, hasSimpleConnectors, hasAdvancedConnectors } = useSubscriptionGating();
  const [activeWizard, setActiveWizard] = useState<string | null>(null);

  const simpleConnectors = CONNECTORS.filter((c) => c.tier === "simple");
  const advancedConnectors = CONNECTORS.filter((c) => c.tier === "advanced");

  const handleSetup = (id: string) => {
    setActiveWizard(id);
  };

  return (
    <div className="space-y-6">
      {/* Simple Connectors */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Simple Connectors</h3>
          <Badge variant="outline" className="text-[10px]">Auto-setup</Badge>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          One-click setup — no developer accounts needed.
        </p>
        <div className="grid gap-3">
          {simpleConnectors.map((c) => (
            <ConnectorCard
              key={c.id}
              connector={c}
              onSetup={handleSetup}
              locked={!hasSimpleConnectors}
            />
          ))}
        </div>
      </div>

      {/* Advanced Connectors */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Lock className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Advanced Connectors</h3>
          <Badge variant="secondary" className="text-[10px]">Pro+</Badge>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Guided setup wizards for messaging platforms. Requires Pro plan or higher.
        </p>
        <div className="grid gap-3">
          {advancedConnectors.map((c) => (
            <ConnectorCard
              key={c.id}
              connector={c}
              onSetup={handleSetup}
              locked={!hasAdvancedConnectors}
            />
          ))}
        </div>
      </div>

      {/* Teaser for free users */}
      {isFreeTier && (
        <Card className="border-dashed border-primary/30 bg-primary/5">
          <CardContent className="p-4 text-center">
            <p className="text-sm font-medium text-foreground">
              🔌 Unlock connectors with a Starter plan or higher
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Connect Gmail, Twilio, WhatsApp, and Telegram to supercharge your agents.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Wizards */}
      <GmailWizard open={activeWizard === "gmail"} onClose={() => setActiveWizard(null)} />
      <TwilioWizard open={activeWizard === "twilio"} onClose={() => setActiveWizard(null)} />
      <WhatsAppWizard open={activeWizard === "whatsapp"} onClose={() => setActiveWizard(null)} />
      <TelegramWizard open={activeWizard === "telegram"} onClose={() => setActiveWizard(null)} />
    </div>
  );
}
