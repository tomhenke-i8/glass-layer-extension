import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ShieldAlert, ExternalLink, Clock } from "lucide-react";
import type { AgentAction } from "@/hooks/useAgentRun";

interface ConsentModalProps {
  action: AgentAction | null;
  onConsent: (actionId: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

const ACTION_LABELS: Record<string, string> = {
  web_navigate: "Navigate to a webpage",
  web_click: "Click an element on a webpage",
  web_type: "Type text into a field",
  web_screenshot: "Take a screenshot",
  send_email: "Send an email",
  send_sms: "Send a text message",
  post_social: "Post to social media",
  api_call: "Make an API request",
  file_operation: "Modify a file",
  wait: "Wait / delay",
};

const RISK_LEVELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  web_navigate: { label: "Low Risk", variant: "secondary" },
  web_click: { label: "Medium Risk", variant: "default" },
  web_type: { label: "Medium Risk", variant: "default" },
  web_screenshot: { label: "Low Risk", variant: "secondary" },
  send_email: { label: "High Risk", variant: "destructive" },
  send_sms: { label: "High Risk", variant: "destructive" },
  post_social: { label: "High Risk", variant: "destructive" },
  api_call: { label: "Medium Risk", variant: "default" },
  file_operation: { label: "Medium Risk", variant: "default" },
  wait: { label: "No Risk", variant: "secondary" },
};

export function ConsentModal({ action, onConsent, onCancel, isLoading }: ConsentModalProps) {
  const [accepted, setAccepted] = useState(false);

  if (!action) return null;

  const risk = RISK_LEVELS[action.action_type] || { label: "Unknown", variant: "default" as const };
  const actionLabel = ACTION_LABELS[action.action_type] || action.action_type;

  const handleConsent = () => {
    if (!accepted) return;
    onConsent(action.id);
    setAccepted(false);
  };

  return (
    <Dialog open={!!action} onOpenChange={() => { setAccepted(false); onCancel(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            Action Requires Your Approval
          </DialogTitle>
          <DialogDescription>
            Glass AI wants to perform the following action. Review and approve to continue.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Action details */}
          <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{actionLabel}</span>
              <Badge variant={risk.variant}>{risk.label}</Badge>
            </div>
            <p className="text-sm text-foreground">{action.description}</p>
            {action.target_url && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <ExternalLink className="h-3 w-3" />
                {action.target_url}
              </div>
            )}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              Step {action.step_index + 1}
            </div>
          </div>

          {/* Consent checkbox */}
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
            <Checkbox
              id="consent"
              checked={accepted}
              onCheckedChange={(v) => setAccepted(v === true)}
              className="mt-0.5"
            />
            <label htmlFor="consent" className="text-sm leading-snug cursor-pointer">
              I understand that Glass AI will perform this action on my behalf. 
              <strong className="block mt-1">I accept full responsibility for the outcome.</strong>
            </label>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            Skip / Cancel
          </Button>
          <Button onClick={handleConsent} disabled={!accepted || isLoading}>
            {isLoading ? "Executing..." : "Approve & Execute"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
