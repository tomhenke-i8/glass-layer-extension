/**
 * Compliance / Privacy Notice Components
 * Displayed during CSV upload and email connection steps.
 */
import { Shield, Info } from "lucide-react";

export function CsvPrivacyNotice() {
  return (
    <div className="flex items-start gap-2 p-3 rounded-lg bg-secondary/50 border border-border text-xs text-muted-foreground">
      <Shield className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
      <div>
        <p className="font-medium text-foreground mb-0.5">Data Privacy</p>
        <p>
          Your prospect data is encrypted at rest and only accessible to your account.
          We never share, sell, or use your contact data for any purpose beyond your campaigns.
          You can delete all imported data at any time.
        </p>
      </div>
    </div>
  );
}

export function EmailOAuthPrivacyNotice() {
  return (
    <div className="flex items-start gap-2 p-3 rounded-lg bg-secondary/50 border border-border text-xs text-muted-foreground">
      <Info className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
      <div>
        <p className="font-medium text-foreground mb-0.5">Email Access Policy</p>
        <p>
          We request read-only access to send campaigns on your behalf.
          We never read, store, or process your personal emails.
          You can revoke access at any time from your Google or Microsoft account settings.
        </p>
      </div>
    </div>
  );
}
