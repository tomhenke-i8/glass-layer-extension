import { useHubHandoff } from "@/hooks/useHubHandoff";
import { ArrowRight, Building2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HubHandoffBanner() {
  const { qualifies, signalCount, threshold, dismissed, loading, dismiss } = useHubHandoff();

  if (loading || !qualifies || dismissed) return null;

  return (
    <div className="mx-4 mb-4 rounded-lg border border-accent/30 bg-accent/10 p-4 relative">
      <button
        onClick={dismiss}
        className="absolute top-2 right-2 text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3">
        <div className="rounded-full bg-accent/20 p-2 mt-0.5">
          <Building2 className="h-5 w-5 text-accent-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-foreground">
            You're managing {signalCount} insurance clients
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Glass AI detected you're working with {signalCount}+ insurance-related contacts and deals.
            Upgrade to <strong>Executive Hub</strong> for carrier quoting, renewal tracking, EFAST2 filings,
            and a full broker command center.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-2 gap-1.5 text-xs"
            onClick={() => window.open("https://innov8.healthcare/hub", "_blank")}
          >
            Explore Executive Hub
            <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
