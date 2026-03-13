import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ShieldAlert, ExternalLink, Clock, ChevronDown, ChevronUp, Eye, Globe, Type, MousePointer, Image } from "lucide-react";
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

const ACTION_ICONS: Record<string, typeof Globe> = {
  web_navigate: Globe,
  web_click: MousePointer,
  web_type: Type,
  web_screenshot: Image,
  send_email: ExternalLink,
  send_sms: ExternalLink,
  post_social: ExternalLink,
  api_call: ExternalLink,
  file_operation: ExternalLink,
  wait: Clock,
};

const RISK_LEVELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive"; color: string }> = {
  web_navigate: { label: "Low Risk", variant: "secondary", color: "text-green-500" },
  web_click: { label: "Medium Risk", variant: "default", color: "text-yellow-500" },
  web_type: { label: "Medium Risk", variant: "default", color: "text-yellow-500" },
  web_screenshot: { label: "Low Risk", variant: "secondary", color: "text-green-500" },
  send_email: { label: "High Risk", variant: "destructive", color: "text-destructive" },
  send_sms: { label: "High Risk", variant: "destructive", color: "text-destructive" },
  post_social: { label: "High Risk", variant: "destructive", color: "text-destructive" },
  api_call: { label: "Medium Risk", variant: "default", color: "text-yellow-500" },
  file_operation: { label: "Medium Risk", variant: "default", color: "text-yellow-500" },
  wait: { label: "No Risk", variant: "secondary", color: "text-muted-foreground" },
};

const RISK_EXPLANATIONS: Record<string, string> = {
  web_navigate: "Opens a URL in the browser. No data is sent or modified.",
  web_click: "Clicks an element which could trigger navigation, form submission, or other actions on the target page.",
  web_type: "Types text into a form field. The content will be visible to the target website.",
  web_screenshot: "Captures a screenshot of the current page for analysis. No external data is shared.",
  send_email: "Sends an email from your connected account. The recipient will receive this message.",
  send_sms: "Sends a text message. Standard messaging rates may apply.",
  post_social: "Publishes content to your social media account. This will be publicly visible.",
  api_call: "Makes a request to an external service which may read or modify data.",
  file_operation: "Creates, modifies, or deletes a file on your system.",
  wait: "Pauses execution for a specified duration. No external actions taken.",
};

export function ConsentModal({ action, onConsent, onCancel, isLoading }: ConsentModalProps) {
  const [accepted, setAccepted] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  if (!action) return null;

  const risk = RISK_LEVELS[action.action_type] || { label: "Unknown", variant: "default" as const, color: "text-muted-foreground" };
  const actionLabel = ACTION_LABELS[action.action_type] || action.action_type;
  const ActionIcon = ACTION_ICONS[action.action_type] || ExternalLink;
  const riskExplanation = RISK_EXPLANATIONS[action.action_type] || "This action interacts with an external system.";
  const resultData = action.result_data as Record<string, unknown> | null;

  const handleConsent = () => {
    if (!accepted) return;
    onConsent(action.id);
    setAccepted(false);
    setDetailsOpen(false);
  };

  return (
    <Dialog open={!!action} onOpenChange={() => { setAccepted(false); setDetailsOpen(false); onCancel(); }}>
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
          {/* Action summary */}
          <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ActionIcon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{actionLabel}</span>
              </div>
              <Badge variant={risk.variant}>{risk.label}</Badge>
            </div>
            <p className="text-sm text-foreground">{action.description}</p>
            {action.target_url && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground bg-background/50 rounded px-2 py-1">
                <Globe className="h-3 w-3 shrink-0" />
                <span className="truncate">{action.target_url}</span>
              </div>
            )}
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              Step {action.step_index + 1}
            </div>
          </div>

          {/* Expandable details */}
          <Collapsible open={detailsOpen} onOpenChange={setDetailsOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="w-full justify-between text-xs text-muted-foreground hover:text-foreground">
                <span className="flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  {detailsOpen ? "Hide details" : "What exactly will happen?"}
                </span>
                {detailsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="rounded-lg border border-border bg-secondary/30 p-4 mt-2 space-y-3 text-sm">
                {/* Risk explanation */}
                <div>
                  <p className="text-xs font-medium text-foreground mb-1">Why this risk level?</p>
                  <p className="text-xs text-muted-foreground">{riskExplanation}</p>
                </div>

                {/* Target URL with preview hint */}
                {action.target_url && (
                  <div>
                    <p className="text-xs font-medium text-foreground mb-1">Target</p>
                    <a
                      href={action.target_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      {action.target_url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                {/* Action-specific context */}
                {action.action_type === "web_type" && resultData?.text_to_type && (
                  <div>
                    <p className="text-xs font-medium text-foreground mb-1">Text that will be typed</p>
                    <div className="bg-background rounded p-2 text-xs text-foreground font-mono whitespace-pre-wrap border">
                      {String(resultData.text_to_type)}
                    </div>
                  </div>
                )}

                {action.action_type === "send_email" && resultData && (
                  <div className="space-y-2">
                    {resultData.to && (
                      <div>
                        <p className="text-xs font-medium text-foreground">To</p>
                        <p className="text-xs text-muted-foreground">{String(resultData.to)}</p>
                      </div>
                    )}
                    {resultData.subject && (
                      <div>
                        <p className="text-xs font-medium text-foreground">Subject</p>
                        <p className="text-xs text-muted-foreground">{String(resultData.subject)}</p>
                      </div>
                    )}
                    {resultData.body && (
                      <div>
                        <p className="text-xs font-medium text-foreground">Body preview</p>
                        <div className="bg-background rounded p-2 text-xs text-foreground whitespace-pre-wrap border max-h-32 overflow-y-auto">
                          {String(resultData.body)}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Screenshot preview if available */}
                {action.screenshot_url && (
                  <div>
                    <p className="text-xs font-medium text-foreground mb-1">Page screenshot</p>
                    <img
                      src={action.screenshot_url}
                      alt="Current page state"
                      className="rounded border max-h-48 w-full object-contain bg-background"
                    />
                  </div>
                )}

                {/* What happens if you approve vs skip */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border">
                  <div>
                    <p className="text-[10px] font-semibold text-green-500 uppercase tracking-wide mb-0.5">If you approve</p>
                    <p className="text-[11px] text-muted-foreground">Glass AI will execute this action and move to the next step.</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">If you skip</p>
                    <p className="text-[11px] text-muted-foreground">This step will be skipped. The agent may not complete the full task.</p>
                  </div>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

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
